'use client';

import { useState } from 'react';
import { getAuditLogs } from '../actions/audit';
import StatusBadge from './ui/StatusBadge';

const PAGE_SIZE = 20;

interface AuditLog {
  id: number; cotation_id: string; client_email: string;
  date_envoi: Date; type_transport: string; numero_relance: number;
  statut: string; message_erreur: string | null;
}

const FIELD: React.CSSProperties = {
  padding: '0 12px', height: '38px', borderRadius: '8px',
  border: '1px solid #e2e8f0', fontSize: '0.875rem',
  color: '#1e293b', background: '#fff', outline: 'none',
  transition: 'border-color 0.15s, box-shadow 0.15s',
};

const CHIP_ACTIVE: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: '5px',
  padding: '3px 10px', borderRadius: '99px',
  background: '#eff6ff', border: '1px solid #bfdbfe',
  color: '#1d4ed8', fontSize: '0.8125rem', fontWeight: 500,
};

export default function AuditTable({ initialLogs }: { initialLogs: AuditLog[] }) {
  const [logs, setLogs]           = useState(initialLogs);
  const [page, setPage]           = useState(0);
  const [typeTransport, setType]  = useState('');
  const [statut, setStatut]       = useState('');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin]     = useState('');
  const [loading, setLoading]     = useState(false);
  const [hasFiltered, setHasFiltered] = useState(false);

  const totalPages = Math.ceil(logs.length / PAGE_SIZE);
  const pageLogs   = logs.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const activeFilters = [
    typeTransport && { label: typeTransport, clear: () => setType('') },
    statut        && { label: statut === 'success' ? 'Succès' : statut === 'erreur' ? 'Erreur' : 'Erreur connexion', clear: () => setStatut('') },
    dateDebut     && { label: `Depuis ${dateDebut}`, clear: () => setDateDebut('') },
    dateFin       && { label: `Jusqu\'au ${dateFin}`, clear: () => setDateFin('') },
  ].filter(Boolean) as { label: string; clear: () => void }[];

  async function handleFilter() {
    setLoading(true);
    const filters: Record<string, unknown> = {};
    if (typeTransport) filters.type_transport = typeTransport;
    if (statut)        filters.statut = statut;
    if (dateDebut)     filters.date_debut = new Date(dateDebut);
    if (dateFin)       filters.date_fin   = new Date(dateFin);
    const result = await getAuditLogs(filters as Parameters<typeof getAuditLogs>[0]);
    setLogs(result);
    setPage(0);
    setLoading(false);
    setHasFiltered(true);
  }

  async function handleReset() {
    setType(''); setStatut(''); setDateDebut(''); setDateFin('');
    setLoading(true);
    const result = await getAuditLogs({});
    setLogs(result);
    setPage(0);
    setLoading(false);
    setHasFiltered(false);
  }

  return (
    <div>

      {/* ── Barre de filtres ── */}
      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px 20px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '14px' }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
          </svg>
          <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Filtres
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '12px', alignItems: 'end' }}>

          {/* Transport */}
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#64748b', marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Transport
            </label>
            <select style={{ ...FIELD, width: '100%', cursor: 'pointer' }} value={typeTransport} onChange={e => setType(e.target.value)}>
              <option value="">Tous les types</option>
              <option value="AIR">✈ Aérien</option>
              <option value="SEA">⚓ Maritime</option>
              <option value="ROAD">🚛 Route</option>
            </select>
          </div>

          {/* Statut */}
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#64748b', marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Statut
            </label>
            <select style={{ ...FIELD, width: '100%', cursor: 'pointer' }} value={statut} onChange={e => setStatut(e.target.value)}>
              <option value="">Tous les statuts</option>
              <option value="success">✓ Succès</option>
              <option value="erreur">✕ Erreur</option>
              <option value="connexion_error">⚠ Erreur connexion</option>
            </select>
          </div>

          {/* Date début */}
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#64748b', marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Du
            </label>
            <input type="date" style={{ ...FIELD, width: '100%' }} value={dateDebut} onChange={e => setDateDebut(e.target.value)} />
          </div>

          {/* Date fin */}
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#64748b', marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Au
            </label>
            <input type="date" style={{ ...FIELD, width: '100%' }} value={dateFin} onChange={e => setDateFin(e.target.value)} />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
            <button
              onClick={handleFilter}
              disabled={loading}
              style={{
                flex: 1, height: '38px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                borderRadius: '8px', background: '#0f172a', color: '#fff', border: 'none',
                fontSize: '0.875rem', fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 0.8s linear infinite' }}>
                  <path d="M21 12a9 9 0 11-6.219-8.56"/>
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
              )}
              {loading ? 'Recherche…' : 'Rechercher'}
            </button>
            {hasFiltered && (
              <button
                onClick={handleReset}
                style={{ height: '38px', width: '38px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '8px', background: '#fff', border: '1px solid #e2e8f0', color: '#64748b', cursor: 'pointer' }}
                title="Réinitialiser les filtres"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 102.13-9.36L1 10"/>
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Chips filtres actifs */}
        {activeFilters.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8', alignSelf: 'center' }}>Actifs :</span>
            {activeFilters.map((f, i) => (
              <button key={i} onClick={f.clear} style={{ ...CHIP_ACTIVE, cursor: 'pointer', border: 'none' }}>
                {f.label}
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Compteur résultats ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>
          <strong style={{ color: '#0f172a' }}>{logs.length}</strong> dossier{logs.length !== 1 ? 's' : ''} trouvé{logs.length !== 1 ? 's' : ''}
        </span>
        {totalPages > 1 && (
          <span style={{ fontSize: '0.8125rem', color: '#94a3b8' }}>
            Page {page + 1} / {totalPages}
          </span>
        )}
      </div>

      {/* ── Table ── */}
      <div style={{ borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              {['Cotation', 'Email client', 'Date d\'envoi', 'Transport', 'Relance', 'Statut', 'Message d\'erreur'].map(col => (
                <th key={col} style={{ padding: '11px 16px', textAlign: 'left', fontWeight: 600, color: '#64748b', fontSize: '0.8125rem', whiteSpace: 'nowrap', letterSpacing: '0.02em' }}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageLogs.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  {/* ── Empty state ── */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '64px 24px', gap: '16px' }}>
                    <div style={{ width: 72, height: 72, borderRadius: '18px', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                        <line x1="8" y1="11" x2="14" y2="11"/>
                      </svg>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <p style={{ fontWeight: 700, fontSize: '1rem', color: '#1e293b', margin: 0 }}>
                        Aucun dossier trouvé
                      </p>
                      <p style={{ fontSize: '0.875rem', color: '#94a3b8', marginTop: '6px', maxWidth: '320px', lineHeight: 1.6 }}>
                        {hasFiltered
                          ? 'Aucun résultat ne correspond à vos critères de recherche. Essayez de modifier ou réinitialiser les filtres.'
                          : 'Le journal d\'audit est vide. Les événements apparaîtront ici dès que le worker enverra des relances.'}
                      </p>
                    </div>
                    {hasFiltered && (
                      <button
                        onClick={handleReset}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 16px', borderRadius: '8px', background: '#0f172a', color: '#fff', border: 'none', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer' }}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                          <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 102.13-9.36L1 10"/>
                        </svg>
                        Réinitialiser les filtres
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : pageLogs.map((log, i) => (
              <tr
                key={log.id}
                style={{ borderBottom: i < pageLogs.length - 1 ? '1px solid #f8fafc' : 'none' }}
              >
                <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontSize: '0.8125rem', color: '#334155', fontWeight: 600 }}>
                  {log.cotation_id}
                </td>
                <td style={{ padding: '12px 16px', color: '#475569' }}>
                  {log.client_email}
                </td>
                <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                  {new Date(log.date_envoi).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ padding: '3px 10px', borderRadius: '99px', background: '#f1f5f9', color: '#475569', fontSize: '0.8125rem', fontWeight: 500 }}>
                    {log.type_transport}
                  </span>
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                  <span style={{ width: 28, height: 28, borderRadius: '50%', background: '#eff6ff', color: '#2563eb', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.8125rem' }}>
                    {log.numero_relance}
                  </span>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <StatusBadge statut={log.statut} />
                </td>
                <td style={{ padding: '12px 16px', maxWidth: '260px' }}>
                  {log.message_erreur
                    ? <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#dc2626', fontSize: '0.8125rem', fontFamily: 'monospace' }} title={log.message_erreur}>{log.message_erreur}</span>
                    : <span style={{ color: '#cbd5e1' }}>—</span>
                  }
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '16px' }}>
          <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>
            Affichage {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, logs.length)} sur {logs.length}
          </span>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              onClick={() => setPage(0)}
              disabled={page === 0}
              style={{ height: 34, width: 34, borderRadius: '7px', border: '1px solid #e2e8f0', background: '#fff', color: '#64748b', cursor: page === 0 ? 'not-allowed' : 'pointer', opacity: page === 0 ? 0.4 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="11 17 6 12 11 7"/><polyline points="18 17 13 12 18 7"/></svg>
            </button>
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              style={{ height: 34, padding: '0 12px', borderRadius: '7px', border: '1px solid #e2e8f0', background: '#fff', color: '#64748b', cursor: page === 0 ? 'not-allowed' : 'pointer', opacity: page === 0 ? 0.4 : 1, fontSize: '0.8125rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
              Précédent
            </button>

            {/* Page numbers */}
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = Math.max(0, Math.min(page - 2, totalPages - 5)) + i;
              return (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  style={{ height: 34, width: 34, borderRadius: '7px', border: '1px solid', borderColor: p === page ? '#2563eb' : '#e2e8f0', background: p === page ? '#2563eb' : '#fff', color: p === page ? '#fff' : '#64748b', cursor: 'pointer', fontSize: '0.8125rem', fontWeight: p === page ? 700 : 400 }}
                >
                  {p + 1}
                </button>
              );
            })}

            <button
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              style={{ height: 34, padding: '0 12px', borderRadius: '7px', border: '1px solid #e2e8f0', background: '#fff', color: '#64748b', cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', opacity: page >= totalPages - 1 ? 0.4 : 1, fontSize: '0.8125rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              Suivant
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
            <button
              onClick={() => setPage(totalPages - 1)}
              disabled={page >= totalPages - 1}
              style={{ height: 34, width: 34, borderRadius: '7px', border: '1px solid #e2e8f0', background: '#fff', color: '#64748b', cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', opacity: page >= totalPages - 1 ? 0.4 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/></svg>
            </button>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
