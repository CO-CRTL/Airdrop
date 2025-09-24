import React, { useEffect, useMemo, useState } from 'react';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

type Props = {
  userId: string;
  readOnly?: boolean; // if true, hide claim actions
  onSelectWindow?: (windowId: string) => void;
};

const client = generateClient<Schema>();

type PoolRow = {
  key: string; // tokenName or 'CO'
  label: string;
  amountAda: number;
};

type WindowRow = {
  id: string; // windowId YYYY-MM-DD
  isSettled: boolean;
  totalPoolAda: number;
  eligible: boolean;
  claimed: boolean;
  pools: PoolRow[];
};

export const WindowRewardsPanel: React.FC<Props> = ({ userId, readOnly, onSelectWindow }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<WindowRow[]>([]);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);

      const [windowsRes, claimsRes] = await Promise.all([
        client.models.SettlementWindow.list({}),
        client.models.AirdropClaim.list({ filter: { userId: { eq: userId } } })
      ]);

      const claims = claimsRes.data || [];

      const windows = (windowsRes.data || []).sort((a, b) => (a.id! < b.id! ? 1 : -1));

      const rowsBuilt: WindowRow[] = [];
      for (const w of windows) {
        const windowId = w.id!;
        const isSettled = !!w.isSettled;
        const totalPoolAda = w.totalPoolAda || 0;
        const eligibleIds = (w.eligibleUserIds || []) as string[];
        const eligible = eligibleIds.includes(userId);
        const claimed = (claims || []).some(c => (c.windowIds || []).includes(windowId));

        // Aggregate airdrop pools for this window by tokenName
        const poolsRes = await client.models.AirdropPool.list({ filter: { windowId: { eq: windowId } } });
        const pools = poolsRes.data || [];
        const byToken: Record<string, number> = {};
        for (const p of pools) {
          const key = p.tokenName || 'Unknown';
          byToken[key] = (byToken[key] || 0) + (p.amountAda || 0);
        }

        // Build rows: CO at the top, then others by ADA desc
        const poolRows: PoolRow[] = [];
        poolRows.push({ key: 'CO', label: 'CO', amountAda: totalPoolAda });
        const others = Object.entries(byToken)
          .map(([k, v]) => ({ key: k, label: k, amountAda: v }))
          .sort((a, b) => b.amountAda - a.amountAda);
        poolRows.push(...others);

        rowsBuilt.push({ id: windowId, isSettled, totalPoolAda, eligible, claimed, pools: poolRows });
      }

      setRows(rowsBuilt);
    } catch (e: any) {
      setError(e?.message || 'Failed to load window rewards');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) load();
  }, [userId]);

  const onClickClaim = (windowId: string) => {
    if (readOnly) return;
    onSelectWindow?.(windowId);
  };

  const OnlineTick: React.FC<{ ok: boolean }> = ({ ok }) => (
    <span title={ok ? 'Eligible (7/7 CoT)' : 'Not eligible'} style={{ color: ok ? '#16a34a' : '#9ca3af' }}>
      {ok ? '✔' : '✕'}
    </span>
  );

  const ClaimedTag: React.FC<{ ok: boolean }> = ({ ok }) => (
    <span style={{
      padding: '2px 6px',
      borderRadius: 6,
      fontSize: '0.75rem',
      background: ok ? '#dcfce7' : '#f3f4f6',
      color: ok ? '#166534' : '#4b5563'
    }}>{ok ? 'Claimed' : 'Unclaimed'}</span>
  );

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <h3 style={{ margin: 0 }}>Window Rewards</h3>
      {error && <div style={{ color: '#b00020' }}>{error}</div>}
      {loading ? (
        <div>Loading…</div>
      ) : rows.length === 0 ? (
        <div style={{ color: '#6b7280' }}>No windows yet.</div>
      ) : (
        rows.map((w) => (
          <div key={w.id} style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <strong>{w.id}</strong>
              <span style={{ fontSize: '0.85rem', color: w.isSettled ? '#16a34a' : '#9ca3af' }}>
                {w.isSettled ? 'Settled' : 'Pending'}
              </span>
              <span style={{ marginLeft: 'auto' }}><OnlineTick ok={w.eligible} /></span>
              <ClaimedTag ok={w.claimed} />
              {!readOnly && w.isSettled && w.eligible && !w.claimed && (
                <button onClick={() => onClickClaim(w.id)} style={{ marginLeft: 8 }}>Claim</button>
              )}
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              {w.pools.map((p, idx) => (
                <div key={`${w.id}-${p.key}-${idx}`} style={{ display: 'flex', gap: 8 }}>
                  <div style={{ width: 120, fontWeight: p.key === 'CO' ? 700 : 500 }}>{p.label}</div>
                  <div style={{ marginLeft: 'auto' }}>{p.amountAda.toFixed(6)} ADA</div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default WindowRewardsPanel;


