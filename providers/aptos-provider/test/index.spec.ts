/**
 * Main test entry point for AptosProvider
 * 
 * This file re-exports from separate test files:
 * - unit.spec.ts: Unit tests (no network required)
 * - integration.spec.ts: Integration & E2E tests (requires TEST_PROJECT_ID)
 * 
 * To run integration tests, set TEST_PROJECT_ID environment variable:
 * TEST_PROJECT_ID=your-project-id npm test
 */

// Unit tests are always run
export * from "./unit.spec.js";

// Integration tests are conditionally run based on TEST_PROJECT_ID
export * from "./integration.spec.js";
