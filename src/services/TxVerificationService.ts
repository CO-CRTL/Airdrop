export interface BoundAddress {
  userId: string;
  address: string;
}

export interface TxVerificationResult {
  ok: boolean;
  reason?: string;
  confirmations?: number;
  txData?: {
    hash: string;
    block: string;
    blockHeight: number;
    slot: number;
    fee: string;
    inputs: any[];
    outputs: any[];
  };
}

export interface WebhookPayload {
  userId: string;
  txHash: string;
  status: 'pending' | 'confirmed' | 'failed';
  confirmations: number;
  timestamp: string;
}

class TxVerificationService {
  private static instance: TxVerificationService;

  // In-memory bindings; replace with real binding store
  private userToAddress: Map<string, string> = new Map();

  static getInstance(): TxVerificationService {
    if (!TxVerificationService.instance) {
      TxVerificationService.instance = new TxVerificationService();
    }
    return TxVerificationService.instance;
  }

  bindUserToAddress(userId: string, address: string): void {
    this.userToAddress.set(userId, address);
  }

  getBoundAddress(userId: string): string | undefined {
    return this.userToAddress.get(userId);
  }

  async verifyActiveTx(userId: string, txHash: string, minConfirmations = 5): Promise<TxVerificationResult> {
    if (!txHash || txHash.length < 20) {
      return { ok: false, reason: 'Invalid tx hash' };
    }
    const bound = this.getBoundAddress(userId);
    if (!bound) {
      return { ok: false, reason: 'No address bound. Complete Connect step first.' };
    }

    try {
      const apiKey = process.env.BLOCKFROST_PROJECT_ID as string;
      if (!apiKey) return { ok: false, reason: 'Missing Blockfrost API key' };
      
      // Get transaction details
      const txRes = await fetch(`https://cardano-mainnet.blockfrost.io/api/v0/txs/${txHash}`, {
        headers: { project_id: apiKey }
      });
      if (!txRes.ok) return { ok: false, reason: `Indexer error ${txRes.status}` };
      const txData = await txRes.json();

      // Get UTXOs to verify zero-sum policy
      const utxoRes = await fetch(`https://cardano-mainnet.blockfrost.io/api/v0/txs/${txHash}/utxos`, {
        headers: { project_id: apiKey }
      });
      if (!utxoRes.ok) return { ok: false, reason: `Indexer error ${utxoRes.status}` };
      const utxoData = await utxoRes.json();

      // Verify transaction involves bound address
      const involves = (
        (utxoData.inputs || []).some((i: any) => i.address === bound) ||
        (utxoData.outputs || []).some((o: any) => o.address === bound)
      );
      if (!involves) return { ok: false, reason: 'Tx does not involve the bound address' };

      // Verify zero-sum policy (only network fees, no value transfer)
      const totalInputValue = (utxoData.inputs || []).reduce((sum: number, input: any) => {
        return sum + parseInt(input.amount?.find((a: any) => a.unit === 'lovelace')?.quantity || '0');
      }, 0);
      
      const totalOutputValue = (utxoData.outputs || []).reduce((sum: number, output: any) => {
        return sum + parseInt(output.amount?.find((a: any) => a.unit === 'lovelace')?.quantity || '0');
      }, 0);

      const fee = parseInt(txData.fee || '0');
      const valueDifference = Math.abs(totalInputValue - totalOutputValue);
      
      // Allow small tolerance for rounding (1 ADA = 1,000,000 lovelace)
      if (valueDifference > 1000000) {
        return { ok: false, reason: 'Transaction violates zero-sum policy (value transfer detected)' };
      }

      // Check confirmations
      const confirmations = txData.confirmations ?? 0;
      if (confirmations < minConfirmations) {
        return { 
          ok: false, 
          reason: 'Insufficient confirmations', 
          confirmations,
          txData: {
            hash: txHash,
            block: txData.block || '',
            blockHeight: txData.block_height || 0,
            slot: txData.slot || 0,
            fee: txData.fee || '0',
            inputs: utxoData.inputs || [],
            outputs: utxoData.outputs || []
          }
        };
      }

      // Send webhook notification for confirmed transaction
      await this.sendWebhookNotification({
        userId,
        txHash,
        status: 'confirmed',
        confirmations,
        timestamp: new Date().toISOString()
      });

      return { 
        ok: true, 
        confirmations,
        txData: {
          hash: txHash,
          block: txData.block || '',
          blockHeight: txData.block_height || 0,
          slot: txData.slot || 0,
          fee: txData.fee || '0',
          inputs: utxoData.inputs || [],
          outputs: utxoData.outputs || []
        }
      };
    } catch (e) {
      console.error('Transaction verification error:', e);
      return { ok: false, reason: 'Verification exception' };
    }
  }

  /**
   * Send webhook notification for transaction status
   */
  private async sendWebhookNotification(payload: WebhookPayload): Promise<void> {
    try {
      const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
      if (!webhookUrl) {
        console.log('No Discord webhook URL configured, skipping notification');
        return;
      }

      const embed = {
        title: '🔗 Transaction Verified',
        description: `On-chain ADA transaction confirmed for user <@${payload.userId}>`,
        color: 0x00ff00, // Green
        fields: [
          {
            name: 'Transaction Hash',
            value: `\`${payload.txHash}\``,
            inline: false
          },
          {
            name: 'Confirmations',
            value: `${payload.confirmations}`,
            inline: true
          },
          {
            name: 'Status',
            value: payload.status === 'confirmed' ? '✅ Confirmed' : '⏳ Pending',
            inline: true
          },
          {
            name: 'Timestamp',
            value: new Date(payload.timestamp).toLocaleString(),
            inline: false
          }
        ],
        footer: {
          text: 'Coins Online - Discord Bot'
        },
        timestamp: payload.timestamp
      };

      await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: `🎉 **Transaction Verification Complete!**`,
          embeds: [embed]
        })
      });

      console.log(`Webhook notification sent for tx ${payload.txHash}`);
    } catch (error) {
      console.error('Failed to send webhook notification:', error);
    }
  }
}

export default TxVerificationService.getInstance();


