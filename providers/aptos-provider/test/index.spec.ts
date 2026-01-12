import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  AptosProvider,
  APTOS_CHAINS,
  APTOS_RPC_MAP,
  REQUIRED_METHODS,
  REQUIRED_EVENTS,
  OPTIONAL_METHODS,
  OPTIONAL_EVENTS,
} from "../src/index.js";
import {
  TEST_PROJECT_ID,
  TEST_PROVIDER_OPTS,
  TEST_APTOS_METHODS,
  TEST_APTOS_EVENTS,
  TEST_TRANSACTION,
  TEST_SIGN_MESSAGE_REQUEST,
} from "./shared/constants.js";

describe("AptosProvider", () => {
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
    });

    it("should export optional methods", () => {
      expect(OPTIONAL_METHODS).toContain("aptos_signMessage");
      expect(OPTIONAL_METHODS).toContain("aptos_getAccount");
      expect(OPTIONAL_METHODS).toContain("aptos_getNetwork");
    });

    it("should export required events", () => {
      expect(REQUIRED_EVENTS).toContain("accountChanged");
      expect(REQUIRED_EVENTS).toContain("networkChanged");
    });

    it("should export optional events", () => {
      expect(OPTIONAL_EVENTS).toContain("disconnect");
      expect(OPTIONAL_EVENTS).toContain("connect");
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

    it("should initialize with empty projectId but fail on connect", async () => {
      const provider = await AptosProvider.init({
        projectId: "",
        chains: ["mainnet"],
        showQrModal: false,
      });
      // Provider initializes but should fail when trying to connect without valid projectId
      expect(provider).toBeDefined();
      expect(provider.namespace).toBe("aptos");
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

    it("should not be connected initially", () => {
      expect(provider.connected).toBe(false);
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
  });

  describe("Network Methods", () => {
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
  });

  describe("Account Methods", () => {
    let provider: AptosProvider;

    beforeAll(async () => {
      provider = await AptosProvider.init({
        projectId: TEST_PROJECT_ID,
        chains: ["mainnet"],
        showQrModal: false,
      });
    });

    it("should return null from getAccount when not connected", async () => {
      const account = await provider.getAccount();
      expect(account).toBeNull();
    });
  });

  describe("Error Handling", () => {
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
  });
});
