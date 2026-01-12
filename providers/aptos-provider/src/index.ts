import { AptosProvider as Provider } from "./AptosProvider.js";

export const AptosProvider = Provider;

export type { RpcEvent, RpcMethod } from "./AptosProvider.js";

export type { AptosProviderOptions } from "./types.js";

export type {
  AptosNetwork,
  AptosNetworkInfo,
  AptosAccountInfo,
  AptosTransaction,
  AptosTransactionPayload,
  AptosTransactionSignature,
  AptosSignTransactionRequest,
  AptosSignTransactionResponse,
  AptosSignAndSubmitTransactionRequest,
  AptosSignAndSubmitTransactionResponse,
  AptosSignMessageRequest,
  AptosSignMessageResponse,
  AptosRpcMap,
  ConnectOps,
  RequestArguments,
  IAptosProvider,
  IAptosProviderEvents,
  IProviderEvents,
  QrModalOptions,
  Metadata,
} from "./types.js";

export {
  REQUIRED_METHODS,
  OPTIONAL_METHODS,
  REQUIRED_EVENTS,
  OPTIONAL_EVENTS,
  APTOS_CHAINS,
  APTOS_RPC_MAP,
  APTOS_MAINNET_CHAIN_ID,
  APTOS_TESTNET_CHAIN_ID,
} from "./constants/rpc.js";

export default Provider;
