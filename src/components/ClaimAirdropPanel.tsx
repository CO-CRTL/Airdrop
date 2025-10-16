import React, { useEffect, useMemo, useState } from 'react';
import AirdropService from '../services/AirdropService';

type BurnMode = 'ASSETS_ONLY' | 'CO_AND_ASSETS';

type Props = {
  userId: string;
  userAddress: string;
};

export const ClaimAirdropPanel: React.FC<Props> = ({ userId, userAddress }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [burnMode, setBurnMode] = useState<BurnMode>('ASSETS_ONLY');
  const [settledWindowIds, setSettledWindowIds] = useState<string[]>([]);
  const [preselected, setPreselected] = useState<AirdropService['ClaimAsset'][]>([] as any);
  const [optional, setOptional] = useState<AirdropService['ClaimAsset'][]>([] as any);
  const [selectedUnits, setSelectedUnits] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [platformTotals, setPlatformTotals] = useState<{ pySupply: number; pyBurnt: number; snekSupply: number; snekBurnt: number } | null>(null);

  const selectedAssets = useMemo(
    () => [...preselected, ...optional].filter(a => selectedUnits[a.unit]),
    [preselected, optional, selectedUnits]
  );

  const totalSelectedValue = useMemo(
    () => selectedAssets.reduce((sum, a) => sum + (a.valueAda || 0), 0),
    [selectedAssets]
  );

  const hasSub1AdaSelected = useMemo(
    () => selectedAssets.some(a => (a.valueAda || 0) < 1),
    [selectedAssets]
  );

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const service = AirdropService.getInstance();
      const build = await service.buildClaim(userId, userAddress);
      setSettledWindowIds(build.settledWindowIds);
      setPreselected(build.preselected as any);
      setOptional(build.optional as any);

      // Load platform totals (supply/burn) from AirdropService or analytics endpoint
      if (service.getPlatformTotals) {
        try {
          const totals = await (service as any).getPlatformTotals();
          setPlatformTotals({
            pySupply: Number(totals?.pySupply || 0),
            pyBurnt: Number(totals?.pyBurnt || 0),
            snekSupply: Number(totals?.snekSupply || 0),
            snekBurnt: Number(totals?.snekBurnt || 0),
          });
        } catch {}
      }

      // Default-select all preselected (>= 1 ADA)
      const defaults: Record<string, boolean> = {};
      for (const a of build.preselected) defaults[a.unit] = true;
      setSelectedUnits(defaults);
    } catch (e: any) {
      setError(e?.message || 'Failed to load claimable assets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId && userAddress) load();
  }, [userId, userAddress]);

  const toggleUnit = (unit: string) => {
    setSelectedUnits(prev => ({ ...prev, [unit]: !prev[unit] }));
  };

  const selectAllGte1Ada = () => {
    const next: Record<string, boolean> = {};
    for (const a of preselected) next[a.unit] = true;
    // keep existing optional selections
    for (const a of optional) if (selectedUnits[a.unit]) next[a.unit] = true;
    setSelectedUnits(next);
  };

  const handlePumpPy = async () => {
    try {
      setSubmitting(true);
      setError(null);
      // PUMP Py by committing to smart contract, binding with player account
      const service = AirdropService.getInstance();
      const result = await service.pumpPy(userId, userAddress);
      alert(`Py pumped successfully! Transaction: ${result.txHash}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to pump Py');
    } finally {
      setSubmitting(false);
    }
  };

  const submit = async () => {
    try {
      setSubmitting(true);
      setError(null);
      setTxHash(null);
      if (selectedAssets.length === 0) {
        throw new Error('Select at least one asset to claim');
      }
      const service = AirdropService.getInstance();
      const claim = await service.submitClaim({
        userId,
        userAddress,
        assets: selectedAssets as any,
        burnMode,
        windowIds: settledWindowIds
      });
      if (!claim) throw new Error('Claim failed');
      // AirdropClaim model stores tx hash; refresh view
      setTxHash(claim.id);
      await load();
    } catch (e: any) {
      setError(e?.message || 'Failed to submit claim');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: '12px' }}>
      <h3 style={{ margin: 0 }}>Claim Dispense</h3>
      {error && (
        <div style={{ color: '#b00020' }}>{error}</div>
      )}
      {loading ? (
        <div>Loading claimable assets…</div>
      ) : (
        <>
          {/* Platform Totals */}
          {platformTotals && (
            <div style={{ display: 'grid', gap: 6, padding: 10, border: '1px solid #E5E7EB', borderRadius: 8, background: '#F9FAFB' }}>
              <div style={{ fontWeight: 700 }}>Platform Totals</div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Py Supply</span>
                <span style={{ fontFamily: 'monospace' }}>{platformTotals.pySupply.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Py Burnt</span>
                <span style={{ fontFamily: 'monospace' }}>{platformTotals.pyBurnt.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>SNEK Supply</span>
                <span style={{ fontFamily: 'monospace' }}>{platformTotals.snekSupply.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>SNEK Burnt</span>
                <span style={{ fontFamily: 'monospace' }}>{platformTotals.snekBurnt.toLocaleString()}</span>
              </div>
            </div>
          )}
          <div style={{ display: 'grid', gap: '8px' }}>
            <div style={{ fontWeight: 600 }}>Settled windows</div>
            <div style={{ fontSize: '0.9rem', color: '#555' }}>
              {settledWindowIds.length > 0 ? settledWindowIds.join(', ') : 'None'}
            </div>
          </div>

          <div style={{ display: 'grid', gap: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 600 }}>Assets ≥ 1 ADA (preselected)</div>
              <button onClick={selectAllGte1Ada} disabled={preselected.length === 0}>
                Select All (≥ 1 ADA)
              </button>
            </div>
            {preselected.length === 0 && (
              <div style={{ fontSize: '0.9rem', color: '#777' }}>No assets above 1 ADA</div>
            )}
            {preselected.map(a => (
              <label key={a.unit} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input type="checkbox" checked={!!selectedUnits[a.unit]} onChange={() => toggleUnit(a.unit)} />
                <span style={{ fontFamily: 'monospace' }}>{a.tokenName}</span>
                <span style={{ marginLeft: 'auto' }}>{a.valueAda.toFixed(4)} ADA</span>
              </label>
            ))}
          </div>

          <div style={{ display: 'grid', gap: '6px', marginTop: 8 }}>
            <div style={{ fontWeight: 600 }}>Optional (&lt; 1 ADA)</div>
            {optional.length === 0 && (
              <div style={{ fontSize: '0.9rem', color: '#777' }}>None available</div>
            )}
            {optional.map(a => (
              <label key={a.unit} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input type="checkbox" checked={!!selectedUnits[a.unit]} onChange={() => toggleUnit(a.unit)} />
                <span style={{ fontFamily: 'monospace' }}>{a.tokenName}</span>
                <span style={{ marginLeft: 'auto' }}>{a.valueAda.toFixed(6)} ADA</span>
              </label>
            ))}
          </div>

          <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
            <div style={{ fontWeight: 600 }}>Burn mode</div>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="radio"
                name="burnMode"
                checked={burnMode === 'ASSETS_ONLY'}
                onChange={() => setBurnMode('ASSETS_ONLY')}
              />
              Assets only (burn 50% Py; keep 50%)
            </label>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="radio"
                name="burnMode"
                checked={burnMode === 'CO_AND_ASSETS'}
                onChange={() => setBurnMode('CO_AND_ASSETS')}
              />
              Py & Assets (burn 50% Py, withdraw remaining 50% → Py = 0)
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 12 }}>
            <div>Total selected value</div>
            <div>{totalSelectedValue.toFixed(6)} ADA</div>
          </div>

          {hasSub1AdaSelected && (
            <div style={{ color: '#B00020', fontSize: '0.85rem' }}>
              Warning: on-chain fees can be high for tokens under ₳1.
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button 
              onClick={handlePumpPy} 
              disabled={submitting}
              style={{ 
                backgroundColor: '#10B981', 
                color: 'white', 
                border: 'none', 
                padding: '8px 16px', 
                borderRadius: '6px',
                fontWeight: '600'
              }}
            >
              🚀 PUMP
            </button>
            <button onClick={submit} disabled={submitting || selectedAssets.length === 0}>
              {submitting ? 'Submitting…' : `Claim ₳${totalSelectedValue.toFixed(6)}`}
            </button>
            <button onClick={load} disabled={submitting}>Refresh</button>
          </div>

          <div style={{ marginTop: 8, color: '#6B7280', fontSize: '0.85rem' }}>
            <strong>Pure Donation System:</strong> 0% platform fees - 100% for the people! 
            You may incur Py burn penalties per your selected mode and on-chain network fees that are outside of our control.
          </div>

          {txHash && (
            <div style={{ marginTop: 8, color: '#0a7' }}>Submitted. Claim id: {txHash}</div>
          )}
        </>
      )}
    </div>
  );
};

export default ClaimAirdropPanel;


