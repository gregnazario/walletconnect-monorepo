import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  AptosProvider,
  APTOS_CHAINS,
  APTOS_RPC_MAP,
  REQUIRED_METHODS,
  REQUIRED_EVENTS,
  OPTIONAL_METHODS,
  OPTIONAL_EVENTS,
  AptosProviderOptions,
} from "../src/index.js";
import {
  TEST_PROJECT_ID,
  TEST_PROVIDER_OPTS,
  TEST_TRANSACTION,
  TEST_SIGN_MESSAGE_REQUEST,
  TEST_APP_METADATA,
} from "./shared/constants.js";

// ============================================================================
// UNIT TESTS - No network required
// ============================================================================

describe("AptosProvider Unit Tests", () => {
  describe("Constants", () => {
    it("should export correct chain IDs", () => {
      expect(APTOS_CHAINS.mainnet).toBe("aptos:mainnet");
      expect(APTOS_CHAINS.testnet).toBe("aptos:testnet");
    });

    it("should export correct RPC URLs", () => {
      expect(APTOS_RPC_MAP["aptos:mainnet"]).toBe("https://api.mainnet.aptoslabs.com/v1");
      expect(APTOS_RPC_MAP["aptos:testnet"]).toBe("https://api.testnet.aptoslabs.com/v1");
    });

    it("should export required methods", () => {
      expect(REQUIRED_METHODS).toContain("aptos_signTransaction");
      expect(REQUIRED_METHODS).toContain("aptos_signAndSubmitTransaction");
      expect(REQUIRED_METHODS.length).toBe(2);
    });

    it("should export optional methods", () => {
      expect(OPTIONAL_METHODS).toContain("aptos_signMessage");
      expect(OPTIONAL_METHODS).toContain("aptos_getAccount");
      expect(OPTIONAL_METHODS).toContain("aptos_getNetwork");
      expect(OPTIONAL_METHODS).toContain("aptos_signTransaction");
      expect(OPTIONAL_METHODS).toContain("aptos_signAndSubmitTransaction");
    });

    it("should export required events", () => {
      expect(REQUIRED_EVENTS).toContain("accountChanged");
      expect(REQUIRED_EVENTS).toContain("networkChanged");
      expect(REQUIRED_EVENTS.length).toBe(2);
    });

    it("should export optional events", () => {
      expect(OPTIONAL_EVENTS).toContain("disconnect");
      expect(OPTIONAL_EVENTS).toContain("connect");
      expect(OPTIONAL_EVENTS).toContain("accountChanged");
      expect(OPTIONAL_EVENTS).toContain("networkChanged");
    });
  });

  describe("Initialization", () => {
    it("should initialize provider with default options", async () => {
      const provider = await AptosProvider.init({
        projectId: TEST_PROJECT_ID,
        chains: ["mainnet"],
        showQrModal: false,
      });

      expect(provider).toBeDefined();
      expect(provider.namespace).toBe("aptos");
      expect(provider.chainId).toBe("mainnet");
      expect(provider.isWalletConnect).toBe(true);
    });

    it("should initialize provider with custom options", async () => {
      const provider = await AptosProvider.init(TEST_PROVIDER_OPTS);

      expect(provider).toBeDefined();
      expect(provider.namespace).toBe("aptos");
    });

    it("should initialize with testnet as primary chain", async () => {
      const provider = await AptosProvider.init({
        projectId: TEST_PROJECT_ID,
        chains: ["testnet"],
        showQrModal: false,
      });

      expect(provider.chainId).toBe("testnet");
    });

    it("should initialize with empty projectId", async () => {
      const provider = await AptosProvider.init({
        projectId: "",
        chains: ["mainnet"],
        showQrModal: false,
      });
      expect(provider).toBeDefined();
      expect(provider.namespace).toBe("aptos");
    });

    it("should initialize with optional chains only", async () => {
      const provider = await AptosProvider.init({
        projectId: TEST_PROJECT_ID,
        optionalChains: ["mainnet", "testnet"],
        showQrModal: false,
      } as AptosProviderOptions);

      expect(provider).toBeDefined();
      expect(provider.chainId).toBe("mainnet");
    });

    it("should initialize with both required and optional chains", async () => {
      const provider = await AptosProvider.init({
        projectId: TEST_PROJECT_ID,
        chains: ["mainnet"],
        optionalChains: ["testnet"],
        showQrModal: false,
      });

      expect(provider).toBeDefined();
      expect(provider.chainId).toBe("mainnet");
    });

    it("should initialize with custom metadata", async () => {
      const provider = await AptosProvider.init({
        projectId: TEST_PROJECT_ID,
        chains: ["mainnet"],
        showQrModal: false,
        metadata: TEST_APP_METADATA,
      });

      expect(provider).toBeDefined();
    });

    it("should initialize with custom RPC map", async () => {
      const customRpcMap = {
        "aptos:mainnet": "https://custom-rpc.example.com/v1",
      };

      const provider = await AptosProvider.init({
        projectId: TEST_PROJECT_ID,
        chains: ["mainnet"],
        showQrModal: false,
        rpcMap: customRpcMap,
      });

      expect(provider).toBeDefined();
    });
  });

  describe("Provider Properties", () => {
    let provider: AptosProvider;

    beforeAll(async () => {
      provider = await AptosProvider.init({
        projectId: TEST_PROJECT_ID,
        chains: ["mainnet"],
        optionalChains: ["testnet"],
        showQrModal: false,
      });
    });

    it("should have correct namespace", () => {
      expect(provider.namespace).toBe("aptos");
    });

    it("should have correct default chainId", () => {
      expect(provider.chainId).toBe("mainnet");
    });

    it("should have isWalletConnect flag", () => {
      expect(provider.isWalletConnect).toBe(true);
    });

    it("should have empty accounts initially", () => {
      expect(provider.accounts).toEqual([]);
    });

    it("should not have session initially", () => {
      expect(provider.session).toBeUndefined();
    });

    it("should have signer (UniversalProvider) initialized", () => {
      expect(provider.signer).toBeDefined();
      expect(provider.signer.client).toBeDefined();
    });

    it("should not be connected initially", () => {
      expect(provider.connected).toBe(false);
    });

    it("should not be connecting initially", () => {
      expect(provider.connecting).toBe(false);
    });
  });

  describe("Event Emitter", () => {
    let provider: AptosProvider;

    beforeAll(async () => {
      provider = await AptosProvider.init({
        projectId: TEST_PROJECT_ID,
        chains: ["mainnet"],
        showQrModal: false,
      });
    });

    it("should support on method", () => {
      const listener = () => {};
      const result = provider.on("connect", listener);
      expect(result).toBe(provider);
      provider.off("connect", listener);
    });

    it("should support once method", () => {
      const listener = () => {};
      const result = provider.once("connect", listener);
      expect(result).toBe(provider);
    });

    it("should support off method", () => {
      const listener = () => {};
      provider.on("connect", listener);
      const result = provider.off("connect", listener);
      expect(result).toBe(provider);
    });

    it("should support removeListener method", () => {
      const listener = () => {};
      provider.on("connect", listener);
      const result = provider.removeListener("connect", listener);
      expect(result).toBe(provider);
    });

    it("should support chaining event methods", () => {
      const listener1 = () => {};
      const listener2 = () => {};
      const result = provider.on("connect", listener1).on("disconnect", listener2);
      expect(result).toBe(provider);
      provider.off("connect", listener1).off("disconnect", listener2);
    });

    it("should emit events", () => {
      let eventFired = false;
      provider.on("chainChanged", () => {
        eventFired = true;
      });
      provider.events.emit("chainChanged", "mainnet");
      expect(eventFired).toBe(true);
    });
  });

  describe("Fallback Methods (No Connection)", () => {
    let provider: AptosProvider;

    beforeAll(async () => {
      provider = await AptosProvider.init({
        projectId: TEST_PROJECT_ID,
        chains: ["mainnet"],
        showQrModal: false,
      });
    });

    it("should return network info from getNetwork (fallback)", async () => {
      const network = await provider.getNetwork();
      expect(network).toBeDefined();
      expect(network.name).toBe("mainnet");
      expect(network.chainId).toBe("aptos:mainnet");
      expect(network.url).toBe("https://api.mainnet.aptoslabs.com/v1");
    });

    it("should return testnet network info when initialized with testnet", async () => {
      const testnetProvider = await AptosProvider.init({
        projectId: TEST_PROJECT_ID,
        chains: ["testnet"],
        showQrModal: false,
      });

      const network = await testnetProvider.getNetwork();
      expect(network.name).toBe("testnet");
      expect(network.chainId).toBe("aptos:testnet");
      expect(network.url).toBe("https://api.testnet.aptoslabs.com/v1");
    });

    it("should return null from getAccount when not connected", async () => {
      const account = await provider.getAccount();
      expect(account).toBeNull();
    });
  });

  describe("Error Handling (No Connection)", () => {
    let provider: AptosProvider;

    beforeAll(async () => {
      provider = await AptosProvider.init({
        projectId: TEST_PROJECT_ID,
        chains: ["mainnet"],
        showQrModal: false,
      });
    });

    it("should throw error when calling request without connection", async () => {
      await expect(
        provider.request({
          method: "aptos_signTransaction",
          params: { transaction: TEST_TRANSACTION },
        }),
      ).rejects.toThrow();
    });

    it("should throw error when calling signTransaction without connection", async () => {
      await expect(provider.signTransaction(TEST_TRANSACTION as any)).rejects.toThrow();
    });

    it("should throw error when calling signAndSubmitTransaction without connection", async () => {
      await expect(provider.signAndSubmitTransaction(TEST_TRANSACTION as any)).rejects.toThrow();
    });

    it("should throw error when calling signMessage without connection", async () => {
      await expect(provider.signMessage(TEST_SIGN_MESSAGE_REQUEST)).rejects.toThrow();
    });

    // Note: enable() calls connect() which requires network connectivity
    // This test is moved to integration tests

    it("should throw error when calling connect without initialized signer client", async () => {
      const uninitializedProvider = new (AptosProvider as any)();
      await expect(uninitializedProvider.connect()).rejects.toThrow(
        "Provider not initialized. Call init() first",
      );
    });
  });

  describe("Type Exports", () => {
    it("should export AptosProvider class", () => {
      expect(AptosProvider).toBeDefined();
      expect(typeof AptosProvider).toBe("function");
    });

    it("should have static init method", () => {
      expect(AptosProvider.init).toBeDefined();
      expect(typeof AptosProvider.init).toBe("function");
    });
  });

  describe("sendAsync Method", () => {
    let provider: AptosProvider;

    beforeAll(async () => {
      provider = await AptosProvider.init({
        projectId: TEST_PROJECT_ID,
        chains: ["mainnet"],
        showQrModal: false,
      });
    });

    it("should have sendAsync method", () => {
      expect(provider.sendAsync).toBeDefined();
      expect(typeof provider.sendAsync).toBe("function");
    });

    it("should call callback with error when not connected", async () => {
      await new Promise<void>((resolve) => {
        provider.sendAsync(
          { method: "aptos_getAccount", params: {} },
          (error, result) => {
            expect(error).toBeDefined();
            resolve();
          },
        );
      });
    });
  });
});
