import { AptosProviderOptions } from "../../src/index.js";

export const TEST_PROJECT_ID = process.env.TEST_PROJECT_ID || "test-project-id";

export const TEST_APTOS_ADDRESS = "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef";
export const TEST_APTOS_PUBLIC_KEY = "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890";

export const TEST_APTOS_ACCOUNT = `aptos:mainnet:${TEST_APTOS_ADDRESS}`;

export const TEST_PROVIDER_OPTS: AptosProviderOptions = {
  projectId: TEST_PROJECT_ID,
  chains: ["mainnet"],
  optionalChains: ["testnet"],
  showQrModal: false,
  metadata: {
    name: "Test App",
    description: "Test App Description",
    url: "https://test.com",
    icons: ["https://test.com/icon.png"],
  },
};

export const TEST_APTOS_METHODS = [
  "aptos_signTransaction",
  "aptos_signAndSubmitTransaction",
  "aptos_signMessage",
  "aptos_getAccount",
  "aptos_getNetwork",
];

export const TEST_APTOS_EVENTS = ["accountChanged", "networkChanged"];

export const TEST_TRANSACTION = {
  payload: {
    type: "entry_function_payload",
    function: "0x1::coin::transfer",
    type_arguments: ["0x1::aptos_coin::AptosCoin"],
    arguments: ["0xrecipient", "1000000"],
  },
};

export const TEST_SIGN_MESSAGE_REQUEST = {
  message: "Hello, Aptos!",
  nonce: "12345",
};
