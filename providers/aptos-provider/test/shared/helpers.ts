import { AptosProvider, AptosProviderOptions } from "../../src/index.js";
import { TEST_PROJECT_ID, TEST_APP_METADATA } from "./constants.js";

export async function initProvider(opts?: Partial<AptosProviderOptions>): Promise<AptosProvider> {
  const defaultOpts: AptosProviderOptions = {
    projectId: TEST_PROJECT_ID,
    chains: ["mainnet"],
    showQrModal: false,
    metadata: TEST_APP_METADATA,
    disableProviderPing: true,
    ...opts,
  };

  return await AptosProvider.init(defaultOpts);
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function deleteProviders(providers: Record<string, any>) {
  for (const key of Object.keys(providers)) {
    const provider = providers[key];
    if (provider?.signer?.client?.core?.relayer) {
      try {
        await provider.signer.client.core.relayer.transportClose();
      } catch (e) {
        // ignore
      }
    }
    if (provider?.client?.core?.relayer) {
      try {
        await provider.client.core.relayer.transportClose();
      } catch (e) {
        // ignore
      }
    }
  }
}

export function throttle(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
