import { AptosProviderOptions } from "../../src/index.js";
import { RelayerTypes } from "@walletconnect/types";

// Test Aptos addresses (64 hex characters)
export const TEST_APTOS_ADDRESS_A = "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef";
export const TEST_APTOS_ADDRESS_B = "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890";
export const TEST_APTOS_ADDRESS_C = "0x9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcba";

export const TEST_APTOS_PUBLIC_KEY_A = "0xpubkey1234567890abcdef1234567890abcdef1234567890abcdef1234567890ab";
export const TEST_APTOS_PUBLIC_KEY_B = "0xpubkeyabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234";

export const ACCOUNTS = {
  a: {
    address: TEST_APTOS_ADDRESS_A,
    publicKey: TEST_APTOS_PUBLIC_KEY_A,
  },
  b: {
    address: TEST_APTOS_ADDRESS_B,
    publicKey: TEST_APTOS_PUBLIC_KEY_B,
  },
  c: {
    address: TEST_APTOS_ADDRESS_C,
    publicKey: TEST_APTOS_PUBLIC_KEY_A,
  },
};

export const TEST_APTOS_MAINNET_CHAIN = "aptos:mainnet";
export const TEST_APTOS_TESTNET_CHAIN = "aptos:testnet";

export const TEST_APTOS_ACCOUNT_MAINNET = `${TEST_APTOS_MAINNET_CHAIN}:${TEST_APTOS_ADDRESS_A}`;
export const TEST_APTOS_ACCOUNT_TESTNET = `${TEST_APTOS_TESTNET_CHAIN}:${TEST_APTOS_ADDRESS_A}`;

export const TEST_PROJECT_ID = process.env.TEST_PROJECT_ID || "test-project-id";

export const TEST_RELAY_URL = process.env.TEST_RELAY_URL
  ? process.env.TEST_RELAY_URL
  : "wss://relay.walletconnect.org";

export const TEST_APP_METADATA = {
  name: "Test Aptos App",
  description: "Test Aptos App for WalletConnect",
  url: "https://walletconnect.com/",
  icons: ["https://avatars.githubusercontent.com/u/37784886"],
};

export const TEST_WALLET_METADATA = {
  name: "Test Aptos Wallet",
  description: "Test Aptos Wallet for WalletConnect",
  url: "https://walletconnect.com/",
  icons: ["https://avatars.githubusercontent.com/u/37784886"],
};

export const TEST_PROVIDER_OPTS: AptosProviderOptions = {
  projectId: TEST_PROJECT_ID,
  chains: ["mainnet"],
  optionalChains: ["testnet"],
  showQrModal: false,
  metadata: TEST_APP_METADATA,
  disableProviderPing: true,
};

export const TEST_WALLET_CLIENT_OPTS = {
  relayUrl: TEST_RELAY_URL,
  metadata: TEST_WALLET_METADATA,
  projectId: TEST_PROJECT_ID,
  logger: "error",
};

export const TEST_APTOS_METHODS = [
  "aptos_signTransaction",
  "aptos_signAndSubmitTransaction",
  "aptos_signMessage",
  "aptos_getAccount",
  "aptos_getNetwork",
];

export const TEST_APTOS_EVENTS = ["accountChanged", "networkChanged"];

export const TEST_RELAY_PROTOCOL = "irn";

export const TEST_RELAY_OPTIONS: RelayerTypes.ProtocolOptions = {
  protocol: TEST_RELAY_PROTOCOL,
};

export const TEST_TRANSACTION = {
  payload: {
    type: "entry_function_payload",
    function: "0x1::coin::transfer",
    type_arguments: ["0x1::aptos_coin::AptosCoin"],
    arguments: [TEST_APTOS_ADDRESS_B, "1000000"],
  },
};

export const TEST_SIGN_MESSAGE_REQUEST = {
  message: "Hello, Aptos!",
  nonce: "12345",
};

export const TEST_NAMESPACES_CONFIG = {
  namespaces: {
    aptos: {
      methods: TEST_APTOS_METHODS,
      chains: [TEST_APTOS_MAINNET_CHAIN, TEST_APTOS_TESTNET_CHAIN],
      events: TEST_APTOS_EVENTS,
    },
  },
};

export const TEST_REQUIRED_NAMESPACES = {
  aptos: {
    methods: ["aptos_signTransaction", "aptos_signAndSubmitTransaction"],
    chains: [TEST_APTOS_MAINNET_CHAIN],
    events: TEST_APTOS_EVENTS,
  },
};

export const TEST_OPTIONAL_NAMESPACES = {
  aptos: {
    methods: TEST_APTOS_METHODS,
    chains: [TEST_APTOS_TESTNET_CHAIN],
    events: TEST_APTOS_EVENTS,
  },
};
