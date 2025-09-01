import { defineFunction } from '@aws-amplify/backend';

export const miningSettlement = defineFunction({
  name: 'mining-settlement',
  entry: './handler.ts',
  runtime: 20,
  timeoutSeconds: 900, // 15 minutes for blockchain operations
  environment: {
    CARDANO_NETWORK: 'mainnet', // or 'testnet' for development
    SETTLEMENT_CONTRACT_ADDRESS: 'addr1...', // Your Aiken smart contract address
    MINING_REWARD_CONTRACT: 'script1...', // Your mining reward script hash
  }
});
