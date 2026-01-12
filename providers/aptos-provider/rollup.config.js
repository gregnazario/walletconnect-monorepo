import { name, dependencies, peerDependencies } from "./package.json";
import createConfig from "../../rollup.config";

// `aptos-provider` has dynamic imports, so we need to enable inlineDynamicImports
const options = { inlineDynamicImports: true };

// keep `@reown/appkit/core` in the external dependencies, else the builds will balloon in size
const externalDependencies = Object.keys({ ...dependencies, ...peerDependencies }).concat(
  "@reown/appkit/core",
);

export default createConfig(name, externalDependencies, options, options, options);
