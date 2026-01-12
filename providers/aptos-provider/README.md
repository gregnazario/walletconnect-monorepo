# @walletconnect/aptos-provider

Aptos Provider for WalletConnect Protocol

## Installation

```bash
npm install @walletconnect/aptos-provider
```

## Usage

### Initialization

```typescript
import { AptosProvider } from "@walletconnect/aptos-provider";

const provider = await AptosProvider.init({
  projectId: "YOUR_PROJECT_ID", // Get one at https://cloud.walletconnect.com
  chains: ["mainnet"], // Required chains
  optionalChains: ["testnet"], // Optional chains
  showQrModal: true, // Show QR modal for pairing
  metadata: {
    name: "My Aptos dApp",
    description: "My Aptos dApp description",
    url: "https://mydapp.com",
    icons: ["https://mydapp.com/icon.png"],
  },
});
```

### Connect to Wallet

```typescript
// Connect and get accounts
await provider.connect();

// Or connect with specific options
await provider.connect({
  chains: ["mainnet"],
  optionalChains: ["testnet"],
});
```

### Get Account Information

```typescript
const account = await provider.getAccount();
console.log(account);
// { address: "0x1234...", publicKey: "0xabcd..." }
```

### Get Network Information

```typescript
const network = await provider.getNetwork();
console.log(network);
// { name: "mainnet", chainId: "aptos:mainnet", url: "https://api.mainnet.aptoslabs.com/v1" }
```

### Sign a Transaction

```typescript
const transaction = {
  payload: {
    type: "entry_function_payload",
    function: "0x1::coin::transfer",
    type_arguments: ["0x1::aptos_coin::AptosCoin"],
    arguments: ["0xrecipient_address", "1000000"], // 0.01 APT
  },
};

const result = await provider.signTransaction(transaction);
console.log(result);
// { signature: "0x..." }
```

### Sign and Submit a Transaction

```typescript
const transaction = {
  payload: {
    type: "entry_function_payload",
    function: "0x1::coin::transfer",
    type_arguments: ["0x1::aptos_coin::AptosCoin"],
    arguments: ["0xrecipient_address", "1000000"],
  },
};

const result = await provider.signAndSubmitTransaction(transaction);
console.log(result);
// { hash: "0x..." }
```

### Sign a Message

```typescript
const result = await provider.signMessage({
  message: "Hello, Aptos!",
  nonce: "12345",
});
console.log(result);
// { signature: "0x...", fullMessage: "...", prefix: "APTOS", nonce: "12345", message: "Hello, Aptos!" }
```

### Using Generic Request

```typescript
// You can also use the generic request method
const result = await provider.request({
  method: "aptos_signMessage",
  params: {
    message: "Hello, Aptos!",
    nonce: "12345",
  },
});
```

### Events

```typescript
// Account changed
provider.on("accountChanged", (account) => {
  console.log("Account changed:", account);
});

// Network changed
provider.on("networkChanged", (network) => {
  console.log("Network changed:", network);
});

// Session events
provider.on("connect", ({ chainId }) => {
  console.log("Connected to chain:", chainId);
});

provider.on("disconnect", () => {
  console.log("Disconnected");
});

provider.on("display_uri", (uri) => {
  console.log("Display URI:", uri);
});
```

### Disconnect

```typescript
await provider.disconnect();
```

## Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `projectId` | `string` | Required | Your WalletConnect project ID |
| `chains` | `AptosNetwork[]` | `["mainnet"]` | Required chains the wallet must support |
| `optionalChains` | `AptosNetwork[]` | `[]` | Optional chains the wallet may support |
| `methods` | `string[]` | `["aptos_signTransaction", "aptos_signAndSubmitTransaction"]` | Required methods |
| `optionalMethods` | `string[]` | All methods | Optional methods |
| `events` | `string[]` | `["accountChanged", "networkChanged"]` | Required events |
| `optionalEvents` | `string[]` | All events | Optional events |
| `rpcMap` | `AptosRpcMap` | Default RPC URLs | Custom RPC URLs for networks |
| `metadata` | `Metadata` | - | Your app's metadata |
| `showQrModal` | `boolean` | `true` | Show QR modal for pairing |
| `qrModalOptions` | `QrModalOptions` | - | Options for QR modal |

## Supported Networks

| Network | Chain ID | RPC URL |
|---------|----------|---------|
| Mainnet | `aptos:mainnet` | `https://api.mainnet.aptoslabs.com/v1` |
| Testnet | `aptos:testnet` | `https://api.testnet.aptoslabs.com/v1` |

## Supported Methods

| Method | Description |
|--------|-------------|
| `aptos_signTransaction` | Sign a transaction without submitting |
| `aptos_signAndSubmitTransaction` | Sign and submit a transaction |
| `aptos_signMessage` | Sign an arbitrary message |
| `aptos_getAccount` | Get current account information |
| `aptos_getNetwork` | Get current network information |

## Supported Events

| Event | Description |
|-------|-------------|
| `accountChanged` | Emitted when the account changes |
| `networkChanged` | Emitted when the network changes |
| `connect` | Emitted when connected |
| `disconnect` | Emitted when disconnected |

## Testing

### Unit Tests

Unit tests don't require network connectivity and can be run without any configuration:

```bash
npm test
```

### Integration & E2E Tests

Integration and E2E tests require a valid WalletConnect project ID. Get one at [WalletConnect Cloud](https://cloud.walletconnect.com).

```bash
TEST_PROJECT_ID=your-project-id npm test
```

### Test Structure

- `test/unit.spec.ts` - Unit tests (40 tests)
  - Constants validation
  - Provider initialization
  - Property checks
  - Event emitter functionality
  - Error handling

- `test/integration.spec.ts` - Integration & E2E tests (requires network)
  - Session management
  - Account & network methods
  - Transaction signing
  - Message signing
  - Session persistence
  - Chain configuration
  - Event emission
  - Disconnect flow

## License

Apache-2.0
