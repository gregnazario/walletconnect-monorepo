import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { SignClient } from "@walletconnect/sign-client";
import { AptosProvider, OPTIONAL_METHODS, OPTIONAL_EVENTS, AptosProviderOptions } from "../src/index.js";
import {
  TEST_PROJECT_ID,
  TEST_PROVIDER_OPTS,
  TEST_TRANSACTION,
  TEST_SIGN_MESSAGE_REQUEST,
  TEST_WALLET_CLIENT_OPTS,
  ACCOUNTS,
  TEST_APTOS_MAINNET_CHAIN,
  TEST_APTOS_TESTNET_CHAIN,
  TEST_WALLET_METADATA,
  TEST_APP_METADATA,
} from "./shared/constants.js";
import { WalletClient } from "./shared/WalletClient.js";
import { deleteProviders, throttle } from "./shared/helpers.js";

// Skip integration tests if no valid project ID is provided
const hasValidProjectId = process.env.TEST_PROJECT_ID && process.env.TEST_PROJECT_ID !== "test-project-id";
const describeIntegration = hasValidProjectId ? describe : describe.skip;

// ============================================================================
// INTEGRATION TESTS - Requires valid project ID and network connectivity
// ============================================================================

describeIntegration("AptosProvider Integration Tests", () => {
  describe("Session Connection with Mock Wallet", () => {
    let provider: AptosProvider;
    let walletClient: WalletClient;

    beforeAll(async () => {
      provider = await AptosProvider.init({
        ...TEST_PROVIDER_OPTS,
        projectId: process.env.TEST_PROJECT_ID!,
      });
      walletClient = await WalletClient.init(provider, {
        ...TEST_WALLET_CLIENT_OPTS,
        projectId: process.env.TEST_PROJECT_ID!,
      });

      // Connect provider to wallet
      await provider.connect({
        chains: ["mainnet"],
        optionalChains: ["testnet"],
      });

      // Wait for connection to settle
      await throttle(500);
    }, 60000);

    afterAll(async () => {
      await deleteProviders({
        provider: provider,
        walletClient: walletClient,
      });
    });

    describe("Session Management", () => {
      it("should have active session after connect", () => {
        expect(provider.session).toBeDefined();
        expect(provider.session?.topic).toBeDefined();
      });

      it("should have accounts after connect", () => {
        expect(provider.accounts).toBeDefined();
        expect(provider.accounts.length).toBeGreaterThan(0);
        expect(provider.accounts[0]).toBe(ACCOUNTS.a.address);
      });

      it("should be connected after connect", () => {
        expect(provider.connected).toBe(true);
      });
    });

    describe("Account Methods", () => {
      it("should get account info", async () => {
        const account = await provider.getAccount();
        expect(account).toBeDefined();
        expect(account?.address).toBe(ACCOUNTS.a.address);
        expect(account?.publicKey).toBe(ACCOUNTS.a.publicKey);
      });
    });

    describe("Network Methods", () => {
      it("should get network info", async () => {
        const network = await provider.getNetwork();
        expect(network).toBeDefined();
        expect(network.name).toBe("mainnet");
        expect(network.chainId).toBe("aptos:mainnet");
        expect(network.url).toBe("https://api.mainnet.aptoslabs.com/v1");
      });
    });

    describe("Transaction Signing", () => {
      it("should sign transaction", async () => {
        const result = await provider.signTransaction(TEST_TRANSACTION as any);
        expect(result).toBeDefined();
        expect(result.signature).toBeDefined();
        expect(result.signature.startsWith("0x")).toBe(true);
      });

      it("should sign and submit transaction", async () => {
        const result = await provider.signAndSubmitTransaction(TEST_TRANSACTION as any);
        expect(result).toBeDefined();
        expect(result.hash).toBeDefined();
        expect(result.hash.startsWith("0x")).toBe(true);
      });
    });

    describe("Message Signing", () => {
      it("should sign message", async () => {
        const result = await provider.signMessage(TEST_SIGN_MESSAGE_REQUEST);
        expect(result).toBeDefined();
        expect(result.signature).toBeDefined();
        expect(result.fullMessage).toBeDefined();
        expect(result.prefix).toBe("APTOS");
        expect(result.nonce).toBe(TEST_SIGN_MESSAGE_REQUEST.nonce);
        expect(result.message).toBe(TEST_SIGN_MESSAGE_REQUEST.message);
      });
    });

    describe("Generic Request Method", () => {
      it("should handle aptos_getAccount via request", async () => {
        const result = await provider.request<{ address: string; publicKey: string }>({
          method: "aptos_getAccount",
          params: {},
        });
        expect(result).toBeDefined();
        expect(result.address).toBe(ACCOUNTS.a.address);
      });

      it("should handle aptos_getNetwork via request", async () => {
        const result = await provider.request<{ name: string; chainId: string; url: string }>({
          method: "aptos_getNetwork",
          params: {},
        });
        expect(result).toBeDefined();
        expect(result.name).toBe("mainnet");
      });

      it("should handle aptos_signMessage via request", async () => {
        const result = await provider.request<{ signature: string }>({
          method: "aptos_signMessage",
          params: TEST_SIGN_MESSAGE_REQUEST,
        });
        expect(result).toBeDefined();
        expect(result.signature).toBeDefined();
      });
    });
  });
});

// ============================================================================
// E2E TESTS - Requires valid project ID and network connectivity
// ============================================================================

describeIntegration("AptosProvider E2E Tests", () => {
  describe("Session Persistence", () => {
    const db = "./test/tmp/aptos-persistence-test.db";

    it("should restore session after reinitialization", async () => {
      const initOptions: AptosProviderOptions = {
        projectId: process.env.TEST_PROJECT_ID!,
        chains: ["mainnet"],
        showQrModal: false,
        storageOptions: {
          database: db,
        },
        metadata: TEST_APP_METADATA,
      };

      // Create initial provider and connect
      const provider = await AptosProvider.init(initOptions);
      const walletClient = await SignClient.init({
        projectId: initOptions.projectId,
        metadata: TEST_WALLET_METADATA,
      });

      await Promise.all([
        new Promise<void>((resolve) => {
          walletClient.on("session_proposal", async (proposal) => {
            await walletClient.approve({
              id: proposal.id,
              namespaces: {
                aptos: {
                  accounts: [`aptos:mainnet:${ACCOUNTS.a.address}`],
                  methods: proposal.params.optionalNamespaces.aptos?.methods || OPTIONAL_METHODS,
                  events: proposal.params.optionalNamespaces.aptos?.events || OPTIONAL_EVENTS,
                },
              },
            });
            resolve();
          });
        }),
        new Promise<void>((resolve) => {
          provider.on("display_uri", (uri) => {
            walletClient.pair({ uri });
            resolve();
          });
        }),
        provider.connect(),
      ]);

      // Verify connection
      const account = await provider.getAccount();
      expect(account?.address).toContain(ACCOUNTS.a.address);

      // Close connections
      await provider.signer.client.core.relayer.transportClose();
      await walletClient.core.relayer.transportClose();

      // Reinitialize and verify session persisted
      const persistedProvider = await AptosProvider.init(initOptions);

      expect(persistedProvider.session).toBeDefined();
      expect(persistedProvider.accounts.length).toBeGreaterThan(0);
      expect(persistedProvider.accounts[0]).toContain(ACCOUNTS.a.address);

      await persistedProvider.signer.client.core.relayer.transportClose();
    }, 60000);
  });

  describe("Required & Optional Chains", () => {
    it("should connect with optional chains only", async () => {
      const initOptions: AptosProviderOptions = {
        projectId: process.env.TEST_PROJECT_ID!,
        optionalChains: ["mainnet", "testnet"],
        showQrModal: false,
        metadata: TEST_WALLET_METADATA,
      };

      const provider = await AptosProvider.init(initOptions);
      const walletClient = await SignClient.init({
        projectId: initOptions.projectId,
        metadata: TEST_WALLET_METADATA,
      });

      await Promise.all([
        new Promise<void>((resolve) => {
          walletClient.on("session_proposal", async (proposal) => {
            const optionalChains = proposal.params.optionalNamespaces.aptos?.chains || [];
            expect(optionalChains).toContain(TEST_APTOS_MAINNET_CHAIN);
            expect(optionalChains).toContain(TEST_APTOS_TESTNET_CHAIN);

            await walletClient.approve({
              id: proposal.id,
              namespaces: {
                aptos: {
                  chains: optionalChains,
                  accounts: optionalChains.map((chain) => `${chain}:${ACCOUNTS.a.address}`),
                  methods: proposal.params.optionalNamespaces.aptos?.methods || [],
                  events: proposal.params.optionalNamespaces.aptos?.events || [],
                },
              },
            });
            resolve();
          });
        }),
        new Promise<void>((resolve) => {
          provider.on("display_uri", (uri) => {
            walletClient.pair({ uri });
            resolve();
          });
        }),
        provider.connect(),
      ]);

      expect(provider.session).toBeDefined();
      expect(provider.accounts.length).toBeGreaterThan(0);

      await provider.signer.client.core.relayer.transportClose();
      await walletClient.core.relayer.transportClose();
    }, 60000);

    it("should connect with required chains", async () => {
      const initOptions: AptosProviderOptions = {
        projectId: process.env.TEST_PROJECT_ID!,
        chains: ["mainnet"],
        optionalChains: ["testnet"],
        showQrModal: false,
        metadata: TEST_WALLET_METADATA,
      };

      const provider = await AptosProvider.init(initOptions);
      const walletClient = await SignClient.init({
        projectId: initOptions.projectId,
        metadata: TEST_WALLET_METADATA,
      });

      await Promise.all([
        new Promise<void>((resolve) => {
          walletClient.on("session_proposal", async (proposal) => {
            await walletClient.approve({
              id: proposal.id,
              namespaces: {
                aptos: {
                  chains: [TEST_APTOS_MAINNET_CHAIN, TEST_APTOS_TESTNET_CHAIN],
                  accounts: [
                    `${TEST_APTOS_MAINNET_CHAIN}:${ACCOUNTS.a.address}`,
                    `${TEST_APTOS_TESTNET_CHAIN}:${ACCOUNTS.a.address}`,
                  ],
                  methods: OPTIONAL_METHODS,
                  events: OPTIONAL_EVENTS,
                },
              },
            });
            resolve();
          });
        }),
        new Promise<void>((resolve) => {
          provider.on("display_uri", (uri) => {
            walletClient.pair({ uri });
            resolve();
          });
        }),
        provider.connect(),
      ]);

      expect(provider.session).toBeDefined();
      expect(provider.chainId).toBe("mainnet");

      await provider.signer.client.core.relayer.transportClose();
      await walletClient.core.relayer.transportClose();
    }, 60000);
  });

  describe("Events", () => {
    it("should emit connect event on successful connection", async () => {
      const provider = await AptosProvider.init({
        projectId: process.env.TEST_PROJECT_ID!,
        chains: ["mainnet"],
        showQrModal: false,
        metadata: TEST_APP_METADATA,
      });

      const walletClient = await SignClient.init({
        projectId: process.env.TEST_PROJECT_ID!,
        metadata: TEST_WALLET_METADATA,
      });

      let connectEventReceived = false;

      await Promise.all([
        new Promise<void>((resolve) => {
          walletClient.on("session_proposal", async (proposal) => {
            await walletClient.approve({
              id: proposal.id,
              namespaces: {
                aptos: {
                  accounts: [`aptos:mainnet:${ACCOUNTS.a.address}`],
                  methods: OPTIONAL_METHODS,
                  events: OPTIONAL_EVENTS,
                },
              },
            });
            resolve();
          });
        }),
        new Promise<void>((resolve) => {
          provider.on("display_uri", (uri) => {
            walletClient.pair({ uri });
            resolve();
          });
        }),
        new Promise<void>((resolve) => {
          provider.on("connect", (info) => {
            connectEventReceived = true;
            expect(info.chainId).toBe("mainnet");
            resolve();
          });
        }),
        provider.connect(),
      ]);

      expect(connectEventReceived).toBe(true);

      await provider.signer.client.core.relayer.transportClose();
      await walletClient.core.relayer.transportClose();
    }, 60000);
  });

  describe("Disconnect", () => {
    it("should disconnect and clear session", async () => {
      const provider = await AptosProvider.init({
        projectId: process.env.TEST_PROJECT_ID!,
        chains: ["mainnet"],
        showQrModal: false,
        metadata: TEST_APP_METADATA,
      });

      const walletClient = await SignClient.init({
        projectId: process.env.TEST_PROJECT_ID!,
        metadata: TEST_WALLET_METADATA,
      });

      // Connect first
      await Promise.all([
        new Promise<void>((resolve) => {
          walletClient.on("session_proposal", async (proposal) => {
            await walletClient.approve({
              id: proposal.id,
              namespaces: {
                aptos: {
                  accounts: [`aptos:mainnet:${ACCOUNTS.a.address}`],
                  methods: OPTIONAL_METHODS,
                  events: OPTIONAL_EVENTS,
                },
              },
            });
            resolve();
          });
        }),
        new Promise<void>((resolve) => {
          provider.on("display_uri", (uri) => {
            walletClient.pair({ uri });
            resolve();
          });
        }),
        provider.connect(),
      ]);

      expect(provider.session).toBeDefined();

      // Disconnect
      await provider.disconnect();

      expect(provider.session).toBeUndefined();
      expect(provider.accounts).toEqual([]);
      expect(provider.chainId).toBe("mainnet");

      await provider.signer.client.core.relayer.transportClose();
      await walletClient.core.relayer.transportClose();
    }, 60000);
  });
});
