/**
 * Aptos RPC Methods
 */
export const REQUIRED_METHODS = ["aptos_signTransaction", "aptos_signAndSubmitTransaction"];

export const OPTIONAL_METHODS = [
  "aptos_signTransaction",
  "aptos_signAndSubmitTransaction",
  "aptos_signMessage",
  "aptos_getAccount",
  "aptos_getNetwork",
];

export const REQUIRED_EVENTS = ["accountChanged", "networkChanged"];

export const OPTIONAL_EVENTS = ["accountChanged", "networkChanged", "disconnect", "connect"];

/**
 * Aptos Network Configuration
 */
export const APTOS_MAINNET_CHAIN_ID = "aptos:mainnet";
export const APTOS_TESTNET_CHAIN_ID = "aptos:testnet";

export const APTOS_CHAINS = {
  mainnet: APTOS_MAINNET_CHAIN_ID,
  testnet: APTOS_TESTNET_CHAIN_ID,
} as const;

export const APTOS_RPC_MAP: Record<string, string> = {
  [APTOS_MAINNET_CHAIN_ID]: "https://api.mainnet.aptoslabs.com/v1",
  [APTOS_TESTNET_CHAIN_ID]: "https://api.testnet.aptoslabs.com/v1",
};

export type AptosChainId = (typeof APTOS_CHAINS)[keyof typeof APTOS_CHAINS];
