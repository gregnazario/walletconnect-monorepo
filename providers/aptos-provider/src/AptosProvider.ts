import { EventEmitter } from "events";
import { getAccountsFromNamespaces, getSdkError, isValidArray } from "@walletconnect/utils";
import { UniversalProvider, Namespace } from "@walletconnect/universal-provider";
import { SessionTypes, SignClientTypes } from "@walletconnect/types";
import { JsonRpcResult } from "@walletconnect/jsonrpc-types";

import {
  IAptosProvider,
  IAptosProviderEvents,
  AptosProviderOptions,
  AptosRpcConfig,
  AptosRpcMap,
  AptosNetworkInfo,
  AptosAccountInfo,
  AptosTransaction,
  AptosSignTransactionResponse,
  AptosSignAndSubmitTransactionResponse,
  AptosSignMessageRequest,
  AptosSignMessageResponse,
  RequestArguments,
  ProviderAccounts,
  ConnectOps,
  AptosNetwork,
} from "./types.js";

import {
  STORAGE_KEY,
  REQUIRED_METHODS,
  REQUIRED_EVENTS,
  OPTIONAL_METHODS,
  OPTIONAL_EVENTS,
  APTOS_CHAINS,
  APTOS_RPC_MAP,
} from "./constants/index.js";

export type RpcMethod =
  | "aptos_signTransaction"
  | "aptos_signAndSubmitTransaction"
  | "aptos_signMessage"
  | "aptos_getAccount"
  | "aptos_getNetwork";

export type RpcEvent = "accountChanged" | "networkChanged" | "disconnect" | "connect";

async function getAppkit() {
  const { createAppKit } = await import("@reown/appkit");
  return createAppKit;
}

export function getAptosChainId(chain: string): string {
  return chain.split(":")[1];
}

export function formatChainId(network: AptosNetwork): string {
  return APTOS_CHAINS[network];
}

export type NamespacesParams = {
  chains: AptosRpcConfig["chains"];
  optionalChains: AptosRpcConfig["optionalChains"];
  methods?: AptosRpcConfig["methods"];
  optionalMethods?: AptosRpcConfig["methods"];
  events?: AptosRpcConfig["events"];
  optionalEvents?: AptosRpcConfig["events"];
  rpcMap: AptosRpcConfig["rpcMap"];
};

export function buildNamespaces(params: NamespacesParams): {
  required?: Namespace;
  optional?: Namespace;
} {
  const { chains, optionalChains, methods, optionalMethods, events, optionalEvents, rpcMap } =
    params;

  if (!isValidArray(chains) && !isValidArray(optionalChains)) {
    throw new Error("Invalid chains: at least one chain must be provided");
  }

  const required: Namespace | undefined = isValidArray(chains)
    ? {
        chains,
        methods: methods || REQUIRED_METHODS,
        events: events || REQUIRED_EVENTS,
        rpcMap: chains.reduce(
          (acc, chain) => {
            acc[chain] = rpcMap[chain];
            return acc;
          },
          {} as Record<string, string>,
        ),
      }
    : undefined;

  const allOptionalChains = [
    ...new Set([...(chains || []), ...(optionalChains || [])]),
  ] as string[];

  const optional: Namespace | undefined = isValidArray(allOptionalChains)
    ? {
        chains: allOptionalChains,
        methods: [
          ...new Set([
            ...(methods || REQUIRED_METHODS),
            ...(optionalMethods || OPTIONAL_METHODS),
          ]),
        ],
        events: [...new Set([...(events || REQUIRED_EVENTS), ...(optionalEvents || OPTIONAL_EVENTS)])],
        rpcMap,
      }
    : undefined;

  return {
    required: required?.chains?.length ? required : undefined,
    optional: optional?.chains?.length ? optional : undefined,
  };
}

export class AptosProvider implements IAptosProvider {
  public events = new EventEmitter();
  public namespace = "aptos";
  public accounts: string[] = [];
  public signer: InstanceType<typeof UniversalProvider>;
  public chainId: string = "mainnet";
  public modal?: any;

  protected rpc: AptosRpcConfig;
  protected readonly STORAGE_KEY = STORAGE_KEY;

  constructor() {
    // assigned during initialize
    this.signer = {} as InstanceType<typeof UniversalProvider>;
    this.rpc = {} as AptosRpcConfig;
  }

  static async init(opts: AptosProviderOptions): Promise<AptosProvider> {
    const provider = new AptosProvider();
    await provider.initialize(opts);
    return provider;
  }

  public async request<T = unknown>(args: RequestArguments, expiry?: number): Promise<T> {
    return await this.signer.request(args, this.formatChainId(this.chainId), expiry);
  }

  public sendAsync(
    args: RequestArguments,
    callback: (error: Error | null, response: JsonRpcResult) => void,
    expiry?: number,
  ): void {
    this.signer.sendAsync(args, callback, this.formatChainId(this.chainId), expiry);
  }

  get connected(): boolean {
    if (!this.signer.client) return false;
    return this.signer.client.core.relayer.connected;
  }

  get connecting(): boolean {
    if (!this.signer.client) return false;
    return this.signer.client.core.relayer.connecting;
  }

  public async enable(): Promise<ProviderAccounts> {
    if (!this.session) await this.connect();
    const account = await this.getAccount();
    return account ? [account.address] : [];
  }

  public async connect(opts?: ConnectOps): Promise<void> {
    if (!this.signer.client) {
      throw new Error("Provider not initialized. Call init() first");
    }

    this.loadConnectOpts(opts);
    const { required, optional } = buildNamespaces(this.rpc);

    try {
      const session = await new Promise<SessionTypes.Struct | undefined>(
        async (resolve, reject) => {
          if (this.rpc.showQrModal) {
            this.modal?.open();

            this.modal?.subscribeState((state: { open: boolean }) => {
              // the modal was closed so reject the promise
              if (!state.open && !this.signer.session) {
                this.signer.abortPairingAttempt();
                reject(new Error("Connection request reset. Please try again."));
              }
            });
          }

          await this.signer
            .connect({
              namespaces: {
                ...(required && {
                  [this.namespace]: required,
                }),
              },
              ...(optional && {
                optionalNamespaces: {
                  [this.namespace]: optional,
                },
              }),
              pairingTopic: opts?.pairingTopic,
            })
            .then((session?: SessionTypes.Struct) => {
              resolve(session);
            })
            .catch((error: Error) => {
              this.modal?.showErrorMessage("Unable to connect");
              reject(new Error(error.message));
            });
        },
      );

      if (!session) return;

      const accounts = getAccountsFromNamespaces(session.namespaces, [this.namespace]);
      this.setChainIds(this.rpc.chains.length ? this.rpc.chains : accounts);
      this.setAccounts(accounts);
      this.events.emit("connect", { chainId: this.chainId });
    } catch (error) {
      this.signer.logger.error(error);
      throw error;
    } finally {
      this.modal?.close();
    }
  }

  public async disconnect(): Promise<void> {
    if (this.session) {
      await this.signer.disconnect();
    }
    this.reset();
  }

  public on: IAptosProviderEvents["on"] = (event, listener) => {
    this.events.on(event, listener);
    return this;
  };

  public once: IAptosProviderEvents["once"] = (event, listener) => {
    this.events.once(event, listener);
    return this;
  };

  public removeListener: IAptosProviderEvents["removeListener"] = (event, listener) => {
    this.events.removeListener(event, listener);
    return this;
  };

  public off: IAptosProviderEvents["off"] = (event, listener) => {
    this.events.off(event, listener);
    return this;
  };

  get isWalletConnect() {
    return true;
  }

  get session() {
    return this.signer.session;
  }

  // ---------- Aptos-specific methods --------------------------------------------- //

  public async getAccount(): Promise<AptosAccountInfo | null> {
    if (!this.session) return null;

    try {
      const result = await this.request<AptosAccountInfo>({
        method: "aptos_getAccount",
        params: {},
      });
      return result;
    } catch {
      // Fallback: parse from session accounts
      if (this.accounts.length > 0) {
        return {
          address: this.accounts[0],
          publicKey: "",
        };
      }
      return null;
    }
  }

  public async getNetwork(): Promise<AptosNetworkInfo> {
    try {
      const result = await this.request<AptosNetworkInfo>({
        method: "aptos_getNetwork",
        params: {},
      });
      return result;
    } catch {
      // Fallback: return current network from state
      return {
        name: this.chainId as AptosNetwork,
        chainId: this.formatChainId(this.chainId),
        url: this.getRpcUrl(this.chainId),
      };
    }
  }

  public async signTransaction(
    transaction: AptosTransaction,
  ): Promise<AptosSignTransactionResponse> {
    return this.request<AptosSignTransactionResponse>({
      method: "aptos_signTransaction",
      params: { transaction },
    });
  }

  public async signAndSubmitTransaction(
    transaction: AptosTransaction,
  ): Promise<AptosSignAndSubmitTransactionResponse> {
    return this.request<AptosSignAndSubmitTransactionResponse>({
      method: "aptos_signAndSubmitTransaction",
      params: { transaction },
    });
  }

  public async signMessage(request: AptosSignMessageRequest): Promise<AptosSignMessageResponse> {
    return this.request<AptosSignMessageResponse>({
      method: "aptos_signMessage",
      params: request,
    });
  }

  // ---------- Protected --------------------------------------------- //

  protected registerEventListeners() {
    this.signer.on("session_event", (payload: SignClientTypes.EventArguments["session_event"]) => {
      const { params } = payload;
      const { event } = params;

      if (event.name === "accountChanged") {
        const accountInfo = event.data as AptosAccountInfo;
        if (accountInfo?.address) {
          this.accounts = [accountInfo.address];
          this.events.emit("accountsChanged", this.accounts);
          this.events.emit("accountChanged", accountInfo);
        }
      } else if (event.name === "networkChanged") {
        const networkInfo = event.data as AptosNetworkInfo;
        if (networkInfo?.name) {
          this.setChainId(networkInfo.name);
          this.events.emit("networkChanged", networkInfo);
        }
      } else {
        this.events.emit(event.name as any, event.data);
      }
      this.events.emit("session_event", payload);
    });

    this.signer.on("accountsChanged", (accounts: string[]) => {
      this.accounts = this.parseAccounts(accounts);
      this.events.emit("accountsChanged", this.accounts);
    });

    this.signer.on("chainChanged", (chainId: string) => {
      const chain = getAptosChainId(chainId);
      this.chainId = chain;
      this.events.emit("chainChanged", chainId);
      this.persist();
    });

    this.signer.on(
      "session_update",
      (payload: SignClientTypes.EventArguments["session_update"]) => {
        this.events.emit("session_update", payload);
      },
    );

    this.signer.on(
      "session_delete",
      (payload: SignClientTypes.EventArguments["session_delete"]) => {
        this.reset();
        this.events.emit("session_delete", payload);
        this.events.emit("disconnect", {
          ...getSdkError("USER_DISCONNECTED"),
          data: payload.topic,
          name: "USER_DISCONNECTED",
        });
      },
    );

    this.signer.on("display_uri", (uri: string) => {
      this.events.emit("display_uri", uri);
    });
  }

  protected isCompatibleChainId(chainId: string): boolean {
    return typeof chainId === "string" ? chainId.startsWith(`${this.namespace}:`) : false;
  }

  protected formatChainId(chainId: string): string {
    return `${this.namespace}:${chainId}`;
  }

  protected parseChainId(chainId: string): string {
    return chainId.split(":")[1];
  }

  protected setChainIds(chains: string[]) {
    const compatible = chains.filter((x) => this.isCompatibleChainId(x));
    const chainIds = compatible.map((c) => this.parseChainId(c));
    if (chainIds.length) {
      this.chainId = chainIds[0];
      this.events.emit("chainChanged", this.chainId);
      this.persist();
    }
  }

  protected setChainId(chain: string) {
    if (this.isCompatibleChainId(`${this.namespace}:${chain}`) || chain === "mainnet" || chain === "testnet") {
      this.chainId = chain;
      this.events.emit("chainChanged", chain);
      this.persist();
    }
  }

  protected parseAccountId(account: string): { chainId: string; address: string } {
    const [namespace, reference, address] = account.split(":");
    const chainId = `${namespace}:${reference}`;
    return { chainId, address };
  }

  protected setAccounts(accounts: string[]) {
    this.accounts = accounts
      .filter((x) => this.parseChainId(this.parseAccountId(x).chainId) === this.chainId)
      .map((x) => this.parseAccountId(x).address);
    this.events.emit("accountsChanged", this.accounts);
  }

  protected getRpcConfig(opts: AptosProviderOptions): AptosRpcConfig {
    const requiredChains = opts?.chains || ["mainnet"];
    const optionalChains = opts?.optionalChains || [];
    const allChains = [...new Set([...requiredChains, ...optionalChains])];

    if (!allChains.length) {
      throw new Error("No chains specified in either `chains` or `optionalChains`");
    }

    const requiredMethods = requiredChains.length ? opts?.methods || REQUIRED_METHODS : [];
    const requiredEvents = requiredChains.length ? opts?.events || REQUIRED_EVENTS : [];
    const optionalMethods = opts?.optionalMethods || OPTIONAL_METHODS;
    const optionalEvents = opts?.optionalEvents || OPTIONAL_EVENTS;
    const rpcMap = opts?.rpcMap || this.buildRpcMap(allChains);
    const qrModalOptions = opts?.qrModalOptions || undefined;

    return {
      chains: requiredChains.map((chain) => formatChainId(chain)),
      optionalChains: optionalChains.map((chain) => formatChainId(chain)),
      methods: requiredMethods,
      events: requiredEvents,
      optionalMethods,
      optionalEvents,
      rpcMap,
      showQrModal: opts?.showQrModal !== false,
      qrModalOptions,
      projectId: opts.projectId,
      metadata: opts.metadata,
    };
  }

  protected buildRpcMap(chains: AptosNetwork[]): AptosRpcMap {
    const map: AptosRpcMap = {};
    chains.forEach((chain) => {
      const chainId = formatChainId(chain);
      map[chainId] = this.getRpcUrl(chain);
    });
    return map;
  }

  protected getRpcUrl(chainId: string): string {
    const fullChainId = chainId.includes(":") ? chainId : formatChainId(chainId as AptosNetwork);
    return this.rpc?.rpcMap?.[fullChainId] || APTOS_RPC_MAP[fullChainId] || APTOS_RPC_MAP["aptos:mainnet"];
  }

  protected async initialize(opts: AptosProviderOptions) {
    this.rpc = this.getRpcConfig(opts);
    this.chainId = this.rpc.chains.length
      ? getAptosChainId(this.rpc.chains[0])
      : getAptosChainId(this.rpc.optionalChains[0]);

    this.signer = await UniversalProvider.init({
      projectId: this.rpc.projectId,
      metadata: this.rpc.metadata,
      disableProviderPing: opts.disableProviderPing,
      relayUrl: opts.relayUrl,
      storageOptions: opts.storageOptions,
      customStoragePrefix: opts.customStoragePrefix,
      telemetryEnabled: opts.telemetryEnabled,
      logger: opts.logger,
    });

    this.registerEventListeners();
    await this.loadPersistedSession();

    if (this.rpc.showQrModal) {
      try {
        const createAppKit = await getAppkit();

        // Build networks for AppKit
        const networks = this.rpc.chains.concat(this.rpc.optionalChains).map((chain) => {
          const chainId = getAptosChainId(chain);
          return {
            id: chain,
            name: `Aptos ${chainId.charAt(0).toUpperCase() + chainId.slice(1)}`,
            nativeCurrency: {
              name: "Aptos",
              symbol: "APT",
              decimals: 8,
            },
            rpcUrls: {
              default: {
                http: [this.getRpcUrl(chain)],
              },
            },
          };
        });

        if (!networks.length) {
          throw new Error("No networks found for WalletConnect");
        }

        const appKit = createAppKit({
          projectId: this.rpc.projectId,
          networks: networks as any,
          universalProvider: this.signer as any,
          manualWCControl: true,
          metadata: this.rpc.metadata,
          ...this.rpc.qrModalOptions,
        });

        if (appKit) {
          this.modal = appKit;
        }
      } catch (e) {
        console.warn(e);
        throw new Error("To use QR modal, please install @reown/appkit package");
      }
    }
  }

  protected loadConnectOpts(opts?: ConnectOps) {
    if (!opts) return;
    const { chains, optionalChains, rpcMap } = opts;

    if (chains && isValidArray(chains)) {
      this.rpc.chains = chains.map((chain) => formatChainId(chain));
      chains.forEach((chain) => {
        const chainId = formatChainId(chain);
        this.rpc.rpcMap[chainId] = rpcMap?.[chainId] || this.getRpcUrl(chain);
      });
    }

    if (optionalChains && isValidArray(optionalChains)) {
      this.rpc.optionalChains = optionalChains.map((chain) => formatChainId(chain));
      optionalChains.forEach((chain) => {
        const chainId = formatChainId(chain);
        this.rpc.rpcMap[chainId] = rpcMap?.[chainId] || this.getRpcUrl(chain);
      });
    }
  }

  protected async loadPersistedSession() {
    if (!this.session) return;

    try {
      const chainId = await this.signer.client.core.storage.getItem(`${this.STORAGE_KEY}/chainId`);

      // cater to both inline & nested namespace formats
      const namespace = this.session.namespaces[`${this.namespace}:${chainId}`]
        ? this.session.namespaces[`${this.namespace}:${chainId}`]
        : this.session.namespaces[this.namespace];

      this.setChainIds(chainId ? [this.formatChainId(chainId)] : namespace?.accounts);
      this.setAccounts(namespace?.accounts);
    } catch (error) {
      this.signer.logger.error("Failed to load persisted session, clearing state...");
      this.signer.logger.error(error);
      await this.disconnect().catch((error) => this.signer.logger.warn(error));
    }
  }

  protected reset() {
    this.chainId = "mainnet";
    this.accounts = [];
  }

  protected persist() {
    if (!this.session) return;
    this.signer.client.core.storage.setItem(`${this.STORAGE_KEY}/chainId`, this.chainId);
  }

  protected parseAccounts(payload: string | string[]): string[] {
    if (typeof payload === "string" || payload instanceof String) {
      return [this.parseAccount(payload as string)];
    }
    return payload.map((account: string) => this.parseAccount(account));
  }

  protected parseAccount = (payload: string): string => {
    return this.isCompatibleChainId(payload) ? this.parseAccountId(payload).address : payload;
  };
}

export default AptosProvider;
