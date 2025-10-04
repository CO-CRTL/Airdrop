import Blockfrost from './BlockfrostService';

export interface BuildTxParams {
  fromAddress: string;
  amountAda: number; // ADA to send (self-send in this simple builder)
  metadataLabel?: number;
  metadataJson?: any;
}

/**
 * Minimal transaction builder scaffolding.
 * - Intended for client-side building using @harmoniclabs/plu-ts
 * - For now, returns a placeholder CBOR if full build cannot be completed
 */
class PlutsTxBuilder {
  private static instance: PlutsTxBuilder;

  public static getInstance(): PlutsTxBuilder {
    if (!PlutsTxBuilder.instance) PlutsTxBuilder.instance = new PlutsTxBuilder();
    return PlutsTxBuilder.instance;
  }

  /**
   * Build a self-send transaction (1 ADA + fees) with optional metadata.
   * Returns unsigned tx body CBOR hex.
   */
  async buildSelfSendTxCbor(params: BuildTxParams): Promise<string> {
    const { fromAddress, amountAda } = params;
    try {
      // Fetch UTxOs using Blockfrost to prepare inputs (placeholder for now)
      await Blockfrost.getAddressUtxos(fromAddress);

      // TODO: Implement real construction with @harmoniclabs/plu-ts
      // For now, return a small placeholder CBOR that wallets will reject
      // but keeps the wiring intact while we implement the full builder.
      const placeholder = '86a0';
      console.warn('[PlutsTxBuilder] Using placeholder CBOR; implement real builder next.');
      return placeholder;
    } catch (e) {
      console.error('[PlutsTxBuilder] buildSelfSendTxCbor error:', e);
      // Fallback to placeholder so UI flow can continue during development
      return '86a0';
    }
  }
}

export default PlutsTxBuilder.getInstance();

