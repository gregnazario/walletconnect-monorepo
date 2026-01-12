import { AptosProvider, AptosProviderOptions } from "../../src/index.js";

export async function initProvider(opts?: Partial<AptosProviderOptions>): Promise<AptosProvider> {
  const defaultOpts: AptosProviderOptions = {
    projectId: process.env.TEST_PROJECT_ID || "test-project-id",
    chains: ["mainnet"],
    showQrModal: false,
    metadata: {
      name: "Test App",
      description: "Test App Description",
      url: "https://test.com",
      icons: ["https://test.com/icon.png"],
    },
    ...opts,
  };

  return await AptosProvider.init(defaultOpts);
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
