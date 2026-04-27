'use client';

import { useState } from 'react';
import type { QuotationRow } from '../actions/quotations';
import StatusBadge from './ui/StatusBadge';

const PAGE_SIZE = 20;

const FIELD: React.CSSProperties = {
  padding: '0 12px', height: '38px', borderRadius: '8px',
  border: '1px solid #e2e8f0', fontSize: '0.875rem',
  color: '#1e293b', background: '#fff', outline: 'none',
};

export default function QuotationsTable({ initialRows }: { initialRows: QuotationRow[] }) {
  const [page, setPage]           = useState(0);
  const [statut, setStatut]       = useState('');
  const [transport, setTransport] = useState('');

  const filtered = initialRows.filter(row => {
    if (statut && row.statut !== statut) return false;
    if (transport && row.type_transport !== transport) return false;
    return true;
  });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const pageRows   = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  function handleReset() {
    setStatut('');
    setTransport('');
    setPage(0);
  }

  return (
    <div>
      {/* Filtres */}
      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px 20px', marginBottom: '20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '12px', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#64748b', marginBottom: '5px', textTransform: 'uppercase' }}>Transport</label>
            <select style={{ ...FIELD, width: '100%' }} value={transport} onChange={e => setTransport(e.target.value)}>
              <option value="">Tous</option>
              <option value="AIR">✈ Aérien</option>
              <option value="SEA">⚓ Maritime</option>
              <option value="ROAD">🚛 Route</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#64748b', marginBottom: '5px', textTransform: 'uppercase' }}>Statut</label>
            <select style={{ ...FIELD, width: '100%' }} value={statut} onChange={e => setStatut(e.target.value)}>
              <option value="">Tous</option>
              <option value="pending">En attente</option>
              <option value="approved">Approuvé</option>
              <option value="stopped">Arrêté</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
            <button onClick={() => setPage(0)} style={{ flex: 1, height: '38px', borderRadius: '8px', background: '#0f172a', color: '#fff', border: 'none', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer' }}>
              Filtrer
            </button>
            <button onClick={handleReset} style={{ height: '38px', width: '38px', borderRadius: '8px', background: '#fff', border: '1px solid #e2e8f0', color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 102.13-9.36L1 10"/></svg>
            </button>
          </div>
        </div>
      </div>

      {/* Compteur */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
        <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>
          <strong style={{ color: '#0f172a' }}>{filtered.length}</strong> cotation{filtered.length !== 1 ? 's' : ''}
        </span>
        {totalPages > 1 && <span style={{ fontSize: '0.8125rem', color: '#94a3b8' }}>Page {page + 1} / {totalPages}</span>}
      </div>

      {/* Table */}
      <div style={{ borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              {['No Cotation', 'Libellé', 'Client', 'Email', 'Transport', 'Date transmission', 'Relances', 'Statut', ''].map(col => (
                <th key={col} style={{ padding: '11px 16px', textAlign: 'left', fontWeight: 600, color: '#64748b', fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr><td colSpan={9}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '64px 24px', gap: '12px' }}>
                  <div style={{ width: 64, height: 64, borderRadius: '16px', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                  </div>
                  <p style={{ fontWeight: 700, color: '#1e293b', margin: 0 }}>Aucune cotation</p>
                  <p style={{ fontSize: '0.875rem', color: '#94a3b8', margin: 0 }}>Le worker n&apos;a pas encore récupéré de cotations depuis BrainOpx.</p>
                </div>
              </td></tr>
            ) : pageRows.map((row, i) => (
              <tr key={row.id} style={{ borderBottom: i < pageRows.length - 1 ? '1px solid #f8fafc' : 'none' }}>
                <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontSize: '0.8125rem', fontWeight: 600, color: '#334155' }}>{row.cotation_id}</td>
                <td style={{ padding: '12px 16px', color: '#475569', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={row.libele_cotation}>{row.libele_cotation}</td>
                <td style={{ padding: '12px 16px', color: '#334155', fontWeight: 500 }}>{row.nom_client}</td>
                <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '0.8125rem' }}>{row.email_client}</td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ padding: '3px 10px', borderRadius: '99px', background: '#f1f5f9', color: '#475569', fontSize: '0.8125rem', fontWeight: 500 }}>{row.type_transport}</span>
                </td>
                <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                  {new Date(row.date_transmission).toLocaleDateString('fr-FR')}
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                  <span style={{ width: 28, height: 28, borderRadius: '50%', background: '#eff6ff', color: '#2563eb', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.8125rem' }}>
                    {row.compteur_relances}
                  </span>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <StatusBadge statut={row.statut} />
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <a
                    href={`/dashboard/audit/${encodeURIComponent(row.cotation_id)}`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 12px', borderRadius: 7, background: '#f1f5f9', color: '#334155', fontSize: '0.8125rem', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}
                  >
                    Détail
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '4px', marginTop: '16px' }}>
          <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} style={{ height: 34, padding: '0 12px', borderRadius: '7px', border: '1px solid #e2e8f0', background: '#fff', color: '#64748b', cursor: page === 0 ? 'not-allowed' : 'pointer', opacity: page === 0 ? 0.4 : 1, fontSize: '0.8125rem', fontWeight: 500 }}>
            Précédent
          </button>
          <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1} style={{ height: 34, padding: '0 12px', borderRadius: '7px', border: '1px solid #e2e8f0', background: '#fff', color: '#64748b', cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', opacity: page >= totalPages - 1 ? 0.4 : 1, fontSize: '0.8125rem', fontWeight: 500 }}>
            Suivant
          </button>
        </div>
      )}
    </div>
  );
}
