import { SignClientTypes } from "@walletconnect/types";
import type { AptosProvider } from "./AptosProvider.js";

/**
 * Aptos Network Types
 */
export type AptosNetwork = "mainnet" | "testnet";

export interface AptosNetworkInfo {
  name: AptosNetwork;
  chainId: string;
  url: string;
}

/**
 * Aptos Account Types
 */
export interface AptosAccountInfo {
  address: string;
  publicKey: string | string[];
}

/**
 * Aptos Transaction Types
 */
export interface AptosTransactionPayload {
  type: string;
  function: string;
  type_arguments: string[];
  arguments: unknown[];
}

export interface AptosTransaction {
  sender?: string;
  sequence_number?: string;
  max_gas_amount?: string;
  gas_unit_price?: string;
  expiration_timestamp_secs?: string;
  payload: AptosTransactionPayload;
  signature?: AptosTransactionSignature;
}

export interface AptosTransactionSignature {
  type: string;
  public_key: string;
  signature: string;
}

export interface AptosSignTransactionRequest {
  transaction: AptosTransaction;
}

export interface AptosSignTransactionResponse {
  signature: string;
}

export interface AptosSignAndSubmitTransactionRequest {
  transaction: AptosTransaction;
}

export interface AptosSignAndSubmitTransactionResponse {
  hash: string;
}

/**
 * Aptos Message Signing Types
 */
export interface AptosSignMessageRequest {
  message: string;
  nonce: string;
  address?: boolean;
  application?: boolean;
  chainId?: boolean;
}

export interface AptosSignMessageResponse {
  signature: string;
  fullMessage: string;
  prefix: string;
  nonce: string;
  message: string;
  bitmap?: number[];
}

/**
 * Aptos RPC Map
 */
export interface AptosRpcMap {
  [chainId: string]: string;
}

/**
 * Provider Configuration
 */
export interface AptosRpcConfig {
  chains: string[];
  optionalChains: string[];
  methods: string[];
  optionalMethods?: string[];
  events: string[];
  optionalEvents?: string[];
  rpcMap: AptosRpcMap;
  projectId: string;
  metadata?: Metadata;
  showQrModal: boolean;
  qrModalOptions?: QrModalOptions;
}

export interface Metadata {
  name: string;
  description: string;
  url: string;
  icons: string[];
}

/**
 * Connect Options
 */
export interface ConnectOps {
  chains?: AptosNetwork[];
  optionalChains?: AptosNetwork[];
  rpcMap?: AptosRpcMap;
  pairingTopic?: string;
}

/**
 * Provider Options
 */
export type AptosProviderOptions = {
  projectId: string;
  /**
   * @note Chains that your app intends to use and the peer MUST support.
   * @default ["mainnet"]
   */
  chains?: AptosNetwork[];
  /**
   * @note Chains that your app MAY attempt to use and the peer MAY support.
   */
  optionalChains?: AptosNetwork[];
  /**
   * @note Methods that your app intends to use and the peer MUST support.
   * @default ["aptos_signTransaction", "aptos_signAndSubmitTransaction"]
   */
  methods?: string[];
  /**
   * @note Methods that your app MAY attempt to use and the peer MAY support.
   */
  optionalMethods?: string[];
  /**
   * @note Events that your app intends to receive and the peer MUST support.
   * @default ["accountChanged", "networkChanged"]
   */
  events?: string[];
  /**
   * @note Events that your app MAY attempt to receive and the peer MAY support.
   */
  optionalEvents?: string[];
  /**
   * @note Custom RPC URLs for Aptos networks
   */
  rpcMap?: AptosRpcMap;
  /**
   * @note Metadata for your application
   */
  metadata?: Metadata;
  /**
   * @note Whether to show the QR modal for pairing
   * @default true
   */
  showQrModal?: boolean;
  /**
   * @note Options for the QR modal
   */
  qrModalOptions?: QrModalOptions;
  /**
   * @note Disable provider ping
   */
  disableProviderPing?: boolean;
  /**
   * @note Custom relay URL
   */
  relayUrl?: string;
  /**
   * @note Storage options
   */
  storageOptions?: any;
  /**
   * @note Custom storage prefix
   */
  customStoragePrefix?: string;
  /**
   * @note Enable telemetry
   */
  telemetryEnabled?: boolean;
  /**
   * @note Logger level
   */
  logger?: string;
};

/**
 * Request Arguments
 */
export interface RequestArguments {
  method: string;
  params?: unknown[] | Record<string, unknown> | object;
}

/**
 * Provider Error
 */
export interface ProviderRpcError extends Error {
  message: string;
  code: number;
  data?: unknown;
}

/**
 * Provider Message
 */
export interface ProviderMessage {
  type: string;
  data: unknown;
}

/**
 * Provider Info
 */
export interface ProviderInfo {
  chainId: string;
}

export type ProviderChainId = ProviderInfo["chainId"];

export type ProviderAccounts = string[];

/**
 * Provider Events
 */
export declare namespace IProviderEvents {
  type Event =
    | "connect"
    | "disconnect"
    | "message"
    | "chainChanged"
    | "accountsChanged"
    | "networkChanged"
    | "accountChanged"
    | "session_delete"
    | "session_event"
    | "session_update"
    | "display_uri";

  interface EventArguments {
    connect: ProviderInfo;
    disconnect: ProviderRpcError;
    message: ProviderMessage;
    chainChanged: ProviderChainId;
    accountsChanged: ProviderAccounts;
    networkChanged: AptosNetworkInfo;
    accountChanged: AptosAccountInfo;
    session_delete: { topic: string };
    session_event: SignClientTypes.EventArguments["session_event"];
    session_update: SignClientTypes.EventArguments["session_delete"];
    display_uri: string;
  }
}

export interface IAptosProviderEvents {
  on: <E extends IProviderEvents.Event>(
    event: E,
    listener: (args: IProviderEvents.EventArguments[E]) => void,
  ) => AptosProvider;

  once: <E extends IProviderEvents.Event>(
    event: E,
    listener: (args: IProviderEvents.EventArguments[E]) => void,
  ) => AptosProvider;

  off: <E extends IProviderEvents.Event>(
    event: E,
    listener: (args: IProviderEvents.EventArguments[E]) => void,
  ) => AptosProvider;

  removeListener: <E extends IProviderEvents.Event>(
    event: E,
    listener: (args: IProviderEvents.EventArguments[E]) => void,
  ) => AptosProvider;

  emit: <E extends IProviderEvents.Event>(
    event: E,
    payload: IProviderEvents.EventArguments[E],
  ) => boolean;
}

export interface IAptosProvider {
  // Connect to wallet
  connect(opts?: ConnectOps): Promise<void>;
  // Disconnect from wallet
  disconnect(): Promise<void>;
  // Make an RPC request
  request<T = unknown>(args: RequestArguments): Promise<T>;
  // Get current account
  getAccount(): Promise<AptosAccountInfo | null>;
  // Get current network
  getNetwork(): Promise<AptosNetworkInfo>;
  // Sign a transaction
  signTransaction(transaction: AptosTransaction): Promise<AptosSignTransactionResponse>;
  // Sign and submit a transaction
  signAndSubmitTransaction(
    transaction: AptosTransaction,
  ): Promise<AptosSignAndSubmitTransactionResponse>;
  // Sign a message
  signMessage(request: AptosSignMessageRequest): Promise<AptosSignMessageResponse>;
}

/**
 * QR Modal Options (compatible with @reown/appkit)
 */
export interface QrModalOptions {
  themeMode?: "dark" | "light";
  themeVariables?: Record<string, string>;
  desktopWallets?: DesktopWallet[];
  mobileWallets?: MobileWallet[];
  walletImages?: Record<string, string>;
  enableExplorer?: boolean;
  explorerRecommendedWalletIds?: string[] | "NONE";
  explorerExcludedWalletIds?: string[] | "ALL";
  privacyPolicyUrl?: string;
  termsOfServiceUrl?: string;
}

export interface MobileWallet {
  id: string;
  name: string;
  links: {
    native: string;
    universal?: string;
  };
}

export interface DesktopWallet {
  id: string;
  name: string;
  links: {
    native: string;
    universal: string;
  };
}
