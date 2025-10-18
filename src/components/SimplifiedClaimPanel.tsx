import React, { useState, useEffect } from 'react';
import { Alert } from 'react-native';

interface SimplifiedClaimPanelProps {
  userId: string;
  userAddress: string;
  onClaimSuccess?: (txHash: string) => void;
}

interface ClaimAsset {
  tokenPolicyId: string;
  tokenName: string;
  amount: number;
  displayName: string;
  adaValue: number;
}

const SimplifiedClaimPanel: React.FC<SimplifiedClaimPanelProps> = ({
  userId,
  userAddress,
  onClaimSuccess
}) => {
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [availableAssets, setAvailableAssets] = useState<ClaimAsset[]>([]);
  const [selectedAssets, setSelectedAssets] = useState<ClaimAsset[]>([]);
  const [pyBalance, setPyBalance] = useState(0);
  const [externalWalletAddress, setExternalWalletAddress] = useState('');

  useEffect(() => {
    loadClaimData();
  }, [userId, userAddress]);

  const loadClaimData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Load available assets for claiming
      const assets = await loadAvailableAssets();
      setAvailableAssets(assets);
      
      // Load Py balance
      const pyBalance = await loadPyBalance();
      setPyBalance(pyBalance);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load claim data');
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableAssets = async (): Promise<ClaimAsset[]> => {
    // This would load from your airdrop service
    return [
      {
        tokenPolicyId: 'policy123',
        tokenName: 'CO',
        amount: 1000,
        displayName: 'CO Tokens',
        adaValue: 10.5
      },
      {
        tokenPolicyId: 'policy456',
        tokenName: 'PY',
        amount: 500,
        displayName: 'PY Tokens',
        adaValue: 5.25
      }
    ];
  };

  const loadPyBalance = async (): Promise<number> => {
    // This would load from your Py service
    return 1000; // Example balance
  };

  const handleAssetToggle = (asset: ClaimAsset) => {
    setSelectedAssets(prev => {
      const isSelected = prev.some(a => a.tokenPolicyId === asset.tokenPolicyId);
      if (isSelected) {
        return prev.filter(a => a.tokenPolicyId !== asset.tokenPolicyId);
      } else {
        return [...prev, asset];
      }
    });
  };

  const selectAllAssets = () => {
    setSelectedAssets(availableAssets);
  };

  const clearSelection = () => {
    setSelectedAssets([]);
  };

  const calculateBurnAmount = (): number => {
    // 50% of Py balance will be burned
    return pyBalance * 0.5;
  };

  const calculateWithdrawAmount = (): number => {
    // 50% of Py balance will be withdrawn
    return pyBalance * 0.5;
  };

  const submitClaim = async () => {
    try {
      setSubmitting(true);
      setError(null);
      setTxHash(null);

      if (selectedAssets.length === 0) {
        throw new Error('Select at least one asset to claim');
      }

      if (!externalWalletAddress.trim()) {
        throw new Error('Enter external wallet address to receive tokens');
      }

      // Show confirmation dialog
      const burnAmount = calculateBurnAmount();
      const withdrawAmount = calculateWithdrawAmount();
      const totalAdaValue = selectedAssets.reduce((sum, asset) => sum + asset.adaValue, 0);

      const confirmed = await new Promise<boolean>((resolve) => {
        Alert.alert(
          'Confirm Claim with 50% Py Burn',
          `This will:
          
• Burn ${burnAmount.toFixed(2)} PY (50% of your balance)
• Withdraw ${withdrawAmount.toFixed(2)} PY to your wallet
• Claim ${totalAdaValue.toFixed(2)} ADA worth of tokens
• Send all tokens to: ${externalWalletAddress}

This action cannot be undone. Continue?`,
          [
            { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Confirm Claim', style: 'destructive', onPress: () => resolve(true) }
          ]
        );
      });

      if (!confirmed) return;

      // Execute claim with 50% Py burn
      const result = await executeClaimWithBurn();
      
      if (result.success) {
        setTxHash(result.txHash);
        onClaimSuccess?.(result.txHash);
        
        Alert.alert(
          'Claim Successful!',
          `Transaction: ${result.txHash}
          
• ${burnAmount.toFixed(2)} PY burned
• ${withdrawAmount.toFixed(2)} PY withdrawn
• ${totalAdaValue.toFixed(2)} ADA worth of tokens claimed`
        );
        
        // Reload data
        await loadClaimData();
      } else {
        throw new Error(result.error || 'Claim failed');
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit claim');
    } finally {
      setSubmitting(false);
    }
  };

  const executeClaimWithBurn = async (): Promise<{ success: boolean; txHash?: string; error?: string }> => {
    try {
      // This would integrate with your actual claim service
      // For now, simulate the transaction
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      return {
        success: true,
        txHash: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-gray-600">Loading claim data...</span>
      </div>
    );
  }

  const burnAmount = calculateBurnAmount();
  const withdrawAmount = calculateWithdrawAmount();
  const totalAdaValue = selectedAssets.reduce((sum, asset) => sum + asset.adaValue, 0);

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Redeem Py Tokens</h2>
        <p className="text-gray-600">
          Redeem your Py tokens with 50% burn: <strong>Spend Py on-chain within the platform</strong>
        </p>
        <div className="mt-2 p-3 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Py Token:</strong> A medium of exchange chosen by the free market. 
            Represents your dedication, loyalty, and risk score to the free world. 
            50% burned at redeem, 50% spent on-chain within the platform.
          </p>
        </div>
      </div>

      {/* Py Balance Display */}
      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Your Py Balance</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-600">Total Py:</span>
            <span className="ml-2 font-semibold">{pyBalance.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-gray-600">Will be burned (50%):</span>
            <span className="ml-2 font-semibold text-red-600">{burnAmount.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-gray-600">Will be withdrawn (50%):</span>
            <span className="ml-2 font-semibold text-green-600">{withdrawAmount.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-gray-600">Final Py balance:</span>
            <span className="ml-2 font-semibold">0.00</span>
          </div>
        </div>
      </div>

      {/* External Wallet Address */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          External Wallet Address (to receive tokens)
        </label>
        <input
          type="text"
          value={externalWalletAddress}
          onChange={(e) => setExternalWalletAddress(e.target.value)}
          placeholder="Enter your Cardano wallet address"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Available Assets */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Available Assets</h3>
          <div className="space-x-2">
            <button
              onClick={selectAllAssets}
              className="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              Select All
            </button>
            <button
              onClick={clearSelection}
              className="px-3 py-1 text-sm bg-gray-500 text-white rounded hover:bg-gray-600"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {availableAssets.map((asset) => (
            <label
              key={asset.tokenPolicyId}
              className="flex items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={selectedAssets.some(a => a.tokenPolicyId === asset.tokenPolicyId)}
                onChange={() => handleAssetToggle(asset)}
                className="mr-3 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <div className="flex-1">
                <div className="font-medium text-gray-900">{asset.displayName}</div>
                <div className="text-sm text-gray-600">
                  Amount: {asset.amount.toLocaleString()} | Value: {asset.adaValue.toFixed(2)} ADA
                </div>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* Summary */}
      {selectedAssets.length > 0 && (
        <div className="mb-6 p-4 bg-green-50 rounded-lg">
          <h4 className="font-semibold text-green-900 mb-2">Claim Summary</h4>
          <div className="text-sm text-green-800 space-y-1">
            <div>• {selectedAssets.length} asset(s) selected</div>
            <div>• Total value: {totalAdaValue.toFixed(2)} ADA</div>
            <div>• Py burned: {burnAmount.toFixed(2)} (50%)</div>
            <div>• Py withdrawn: {withdrawAmount.toFixed(2)} (50%)</div>
            <div>• Final Py balance: 0.00</div>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      )}

      {/* Success Display */}
      {txHash && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-800 text-sm">
            <strong>Transaction successful!</strong> Hash: {txHash}
          </p>
        </div>
      )}

      {/* Submit Button */}
      <button
        onClick={submitClaim}
        disabled={submitting || selectedAssets.length === 0 || !externalWalletAddress.trim()}
        className="w-full py-3 px-4 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
      >
        {submitting ? (
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
            Processing Claim...
          </div>
        ) : (
          `Claim with 50% Py Burn (${totalAdaValue.toFixed(2)} ADA)`
        )}
      </button>

      {/* Important Notice */}
      <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
        <p className="text-sm text-yellow-800">
          <strong>Important:</strong> This action will burn 50% of your Py balance and withdraw the remaining 50%. 
          Your final Py balance will be 0. This action cannot be undone.
        </p>
      </div>
    </div>
  );
};

export default SimplifiedClaimPanel;
