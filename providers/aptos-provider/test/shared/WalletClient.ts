/* eslint-disable no-case-declarations */
import SignClient from "@walletconnect/sign-client";
import { formatJsonRpcError, formatJsonRpcResult } from "@walletconnect/jsonrpc-utils";
import { SignClientTypes, SessionTypes } from "@walletconnect/types";
import { getSdkError } from "@walletconnect/utils";
import { AptosProvider } from "../../src/index.js";
import {
  ACCOUNTS,
  TEST_APTOS_MAINNET_CHAIN,
} from "./constants.js";

export interface WalletClientOpts {
  address: string;
  publicKey: string;
  network: string;
}

export type WalletClientAsyncOpts = Partial<WalletClientOpts> & SignClientTypes.Options;

/**
 * Mock Aptos Wallet Client for testing
 * Simulates an Aptos wallet that can respond to WalletConnect requests
 */
export class WalletClient {
  public provider: AptosProvider;
  public address: string;
  public publicKey: string;
  public network: string;
  public client?: SignClient;
  public topic?: string;
  public namespaces?: SessionTypes.Namespaces;

  static async init(
    provider: AptosProvider,
    opts: Partial<WalletClientAsyncOpts>,
  ): Promise<WalletClient> {
    const walletClient = new WalletClient(provider, opts);
    await walletClient.initialize(opts);
    return walletClient;
  }

  get accounts() {
    return [this.address];
  }

  constructor(provider: AptosProvider, opts: Partial<WalletClientOpts>) {
    this.provider = provider;
    this.address = opts?.address || ACCOUNTS.a.address;
    this.publicKey = opts?.publicKey || ACCOUNTS.a.publicKey;
    this.network = opts?.network || "mainnet";
  }

  public async changeAccount(address: string, publicKey: string) {
    this.address = address;
    this.publicKey = publicKey;
    await this.updateAccounts();
  }

  public async changeNetwork(network: string) {
    this.network = network;
    await this.updateNetwork();
  }

  public async disconnect() {
    if (!this.client) return;
    if (!this.topic) return;
    await this.client.disconnect({
      topic: this.topic,
      reason: getSdkError("USER_DISCONNECTED"),
    });
  }

  private async emitAccountChangedEvent() {
    if (typeof this.client === "undefined") return;
    if (typeof this.topic === "undefined") return;
    const event = {
      name: "accountChanged",
      data: {
        address: this.address,
        publicKey: this.publicKey,
      },
    };
    await this.client.emit({
      topic: this.topic,
      event,
      chainId: `aptos:${this.network}`,
    });
  }

  private async emitNetworkChangedEvent() {
    if (typeof this.client === "undefined") return;
    if (typeof this.topic === "undefined") return;
    const event = {
      name: "networkChanged",
      data: {
        name: this.network,
        chainId: `aptos:${this.network}`,
        url: this.getRpcUrl(),
      },
    };
    await this.client.emit({
      topic: this.topic,
      event,
      chainId: `aptos:${this.network}`,
    });
  }

  private getRpcUrl(): string {
    switch (this.network) {
      case "mainnet":
        return "https://api.mainnet.aptoslabs.com/v1";
      case "testnet":
        return "https://api.testnet.aptoslabs.com/v1";
      default:
        return "https://api.mainnet.aptoslabs.com/v1";
    }
  }

  private async updateSession() {
    if (typeof this.client === "undefined") return;
    if (typeof this.topic === "undefined") return;
    if (typeof this.namespaces === "undefined") return;
    await this.client.update({ topic: this.topic, namespaces: this.namespaces });
  }

  private async updateAccounts() {
    await this.updateSession();
    await this.emitAccountChangedEvent();
  }

  private async updateNetwork() {
    await this.updateSession();
    await this.emitNetworkChangedEvent();
  }

  private async initialize(opts?: SignClientTypes.Options) {
    this.client = await SignClient.init(opts);
    this.registerEventListeners();
  }

  private registerEventListeners() {
    if (typeof this.client === "undefined") {
      throw new Error("Sign Client not initialized");
    }

    // auto-pair
    this.provider.on("display_uri", async (uri: string) => {
      if (typeof this.client === "undefined") throw new Error("Sign Client not initialized");
      await this.client.pair({ uri });
    });

    // auto-approve session proposals
    this.client.on(
      "session_proposal",
      async (proposal: SignClientTypes.EventArguments["session_proposal"]) => {
        if (typeof this.client === "undefined") throw new Error("Sign Client not initialized");
        const { id, requiredNamespaces, optionalNamespaces, relays } = proposal.params;

        const namespaces: SessionTypes.Namespaces = {};

        // Handle required namespaces
        Object.entries(requiredNamespaces).forEach(([key, value]) => {
          namespaces[key] = {
            chains: value.chains,
            methods: value.methods,
            events: value.events,
            accounts: value.chains?.map((chain) => `${chain}:${this.address}`) || [],
          };
        });

        // Handle optional namespaces
        Object.entries(optionalNamespaces).forEach(([key, value]) => {
          if (namespaces[key]) {
            // Merge with existing
            namespaces[key] = {
              ...namespaces[key],
              chains: [...new Set([...(namespaces[key].chains || []), ...(value.chains || [])])],
              methods: [...new Set([...namespaces[key].methods, ...value.methods])],
              events: [...new Set([...namespaces[key].events, ...value.events])],
              accounts: [
                ...new Set([
                  ...namespaces[key].accounts,
                  ...(value.chains?.map((chain) => `${chain}:${this.address}`) || []),
                ]),
              ],
            };
          } else {
            namespaces[key] = {
              chains: value.chains,
              methods: value.methods,
              events: value.events,
              accounts: value.chains?.map((chain) => `${chain}:${this.address}`) || [],
            };
          }
        });

        const { acknowledged } = await this.client.approve({
          id,
          relayProtocol: relays[0].protocol,
          namespaces,
        });

        const session = await acknowledged();
        this.topic = session.topic;
        this.namespaces = namespaces;
      },
    );

    // auto-respond to session requests
    this.client.on(
      "session_request",
      async (requestEvent: SignClientTypes.EventArguments["session_request"]) => {
        if (typeof this.client === "undefined") {
          throw new Error("Sign Client not initialized");
        }
        const { topic, params, id } = requestEvent;
        const { chainId, request } = params;

        // ignore if unmatched topic
        if (topic !== this.topic) return;

        try {
          // reject if no present target chainId
          if (typeof chainId === "undefined") {
            throw new Error("Missing target chainId");
          }

          let result: any;

          switch (request.method) {
            case "aptos_getAccount":
              result = {
                address: this.address,
                publicKey: this.publicKey,
              };
              break;

            case "aptos_getNetwork":
              result = {
                name: this.network,
                chainId: `aptos:${this.network}`,
                url: this.getRpcUrl(),
              };
              break;

            case "aptos_signTransaction":
              // Mock signed transaction response
              result = {
                signature: `0xmocksignature${Date.now().toString(16)}`,
              };
              break;

            case "aptos_signAndSubmitTransaction":
              // Mock transaction hash response
              result = {
                hash: `0xmocktxhash${Date.now().toString(16)}`,
              };
              break;

            case "aptos_signMessage":
              const messageParams = request.params as any;
              result = {
                signature: `0xmockmessagesig${Date.now().toString(16)}`,
                fullMessage: `APTOS\nmessage: ${messageParams.message}\nnonce: ${messageParams.nonce}`,
                prefix: "APTOS",
                nonce: messageParams.nonce,
                message: messageParams.message,
              };
              break;

            default:
              // Reject unknown methods
              throw new Error(`Unknown method: ${request.method}`);
          }

          // reject if undefined result
          if (typeof result === "undefined") {
            throw new Error("Result was undefined");
          }

          const response = formatJsonRpcResult(id, result);
          await this.client.respond({ topic, response });
        } catch (e: any) {
          const message = e.message || e.toString();
          const response = formatJsonRpcError(id, message);
          await this.client.respond({ topic, response });
        }
      },
    );
  }
}
