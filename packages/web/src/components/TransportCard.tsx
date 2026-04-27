'use client';

import { useState } from 'react';
import { upsertRelayConfig, type RelayConfigRow } from '../actions/relay-config';
import { upsertTemplate, deleteTemplate, type EmailTemplateRow } from '../actions/templates';
import TemplateEditor from './forms/TemplateEditor';
import ConfirmDialog from './ui/ConfirmDialog';

const TRANSPORT_ICONS: Record<string, React.ReactNode> = {
  'Aérien': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.8 19.2L16 11l3.5-3.5C21 6 21 4 19 4c-1 0-2 .5-2.5 1L13 8.8 4.8 7 3 8.8l7 3.1-2.3 2.3-2.8-.9L3 15l3 1 1 3 1.8-1.8-.9-2.8 2.3-2.3 3.1 7L15.2 21l-1.2-8.2z"/>
    </svg>
  ),
  'Maritime': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 20a2.4 2.4 0 001.5.5 2.5 2.5 0 002-.9 2.5 2.5 0 002 .9 2.5 2.5 0 002-.9 2.5 2.5 0 002 .9 2.4 2.4 0 001.5-.5"/>
      <path d="M4 18l1-4h14l1 4"/><path d="M12 2v9"/><path d="M8 11l4-4 4 4"/>
    </svg>
  ),
  'Route': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/>
      <circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>
    </svg>
  ),
};

interface Props {
  typeTransport: string;
  relayConfigs: RelayConfigRow[];
  templates: EmailTemplateRow[];
}

function ordinal(n: number) {
  return n === 1 ? '1ère relance' : `${n}ème relance`;
}

export default function TransportCard({ typeTransport, relayConfigs, templates }: Props) {
  const existingMax = relayConfigs
    .filter(c => c.type_transport === typeTransport)
    .reduce((m, c) => Math.max(m, c.numero_relance), 3);

  const buildNums = (max: number) => Array.from({ length: max }, (_, i) => i + 1);

  const [nums, setNums]           = useState<number[]>(buildNums(existingMax));
  const [openNum, setOpenNum]     = useState<number | null>(1);
  const [confirmDel, setConfirmDel] = useState<number | null>(null);
  const [errors, setErrors]       = useState<Record<string, string>>({});
  const [success, setSuccess]     = useState<Record<string, boolean>>({});
  const [editingTpl, setEditingTpl] = useState<Record<number, boolean>>({});

  const getCfg = (n: number) => relayConfigs.find(c => c.type_transport === typeTransport && c.numero_relance === n);
  const getTpl = (n: number) => templates.find(t => t.type_transport === typeTransport && t.numero_relance === n);

  const [delays, setDelays] = useState<Record<number, number>>(() =>
    Object.fromEntries(buildNums(existingMax).map(n => [n, getCfg(n)?.delai_heures ?? n * 24]))
  );
  const [tplData, setTplData] = useState<Record<number, { sujet: string; corpsHtml: string }>>(() =>
    Object.fromEntries(buildNums(existingMax).map(n => [n, { sujet: getTpl(n)?.sujet ?? '', corpsHtml: getTpl(n)?.corps_html ?? '' }]))
  );

  const setErr = (k: string, m: string) => setErrors(p => ({ ...p, [k]: m }));
  const setOk  = (k: string) => {
    setErrors(p => { const x = { ...p }; delete x[k]; return x; });
    setSuccess(p => ({ ...p, [k]: true }));
    setTimeout(() => setSuccess(p => { const x = { ...p }; delete x[k]; return x; }), 2500);
  };

  const addRelance = () => {
    const next = nums.length + 1;
    setNums(p => [...p, next]);
    setDelays(p => ({ ...p, [next]: next * 24 }));
    setTplData(p => ({ ...p, [next]: { sujet: '', corpsHtml: '' } }));
    setOpenNum(next);
  };

  const confirmRemove = async (n: number) => {
    const tpl = getTpl(n);
    if (tpl) await deleteTemplate(tpl.id);
    setNums(p => p.filter(x => x !== n));
    if (openNum === n) setOpenNum(null);
    setConfirmDel(null);
  };

  const saveDelay = async (n: number) => {
    const r = await upsertRelayConfig({ type_transport: typeTransport, numero_relance: n, delai_heures: delays[n] ?? 24 });
    r.error ? setErr(`d${n}`, r.error) : setOk(`d${n}`);
  };

  const saveTpl = async (n: number) => {
    const { sujet, corpsHtml } = tplData[n] ?? { sujet: '', corpsHtml: '' };
    const r = await upsertTemplate({ type_transport: typeTransport, numero_relance: n, sujet, corps_html: corpsHtml });
    if (r.error) {
      setErr(`t${n}`, r.error);
    } else {
      setOk(`t${n}`);
      setEditingTpl(p => ({ ...p, [n]: false }));
    }
  };

  return (
    <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>

      {/* ── En-tête de la carte ── */}
      <div style={{ padding: '18px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: 42, height: 42, borderRadius: '10px', background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {TRANSPORT_ICONS[typeTransport]}
          </div>
          <div>
            <h2 style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a', margin: 0 }}>{typeTransport}</h2>
            <p style={{ fontSize: '0.8125rem', color: '#94a3b8', margin: 0, marginTop: '2px' }}>
              {nums.length} niveau{nums.length > 1 ? 'x' : ''} de relance configuré{nums.length > 1 ? 's' : ''}
            </p>
          </div>
        </div>

        {/* Bouton Ajouter une relance */}
        <button
          onClick={addRelance}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '7px',
            padding: '9px 16px', borderRadius: '9px',
            background: '#0f172a', color: '#fff', border: 'none',
            fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Ajouter une relance
        </button>
      </div>

      {/* ── Liste des relances ── */}
      {nums.map((n, idx) => {
        const isOpen    = openNum === n;
        const canDelete = n >= 4;   // suppression uniquement à partir de la 4ème
        const delayVal  = delays[n] ?? n * 24;
        const tpl       = tplData[n] ?? { sujet: '', corpsHtml: '' };

        return (
          <div key={n} style={{ borderBottom: idx < nums.length - 1 ? '1px solid #f8fafc' : 'none' }}>

            {/* Ligne accordéon */}
            <div style={{ display: 'flex', alignItems: 'center', paddingRight: '16px' }}>
              <button
                onClick={() => setOpenNum(isOpen ? null : n)}
                style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '10px', padding: '13px 24px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
              >
                {/* Numéro badge */}
                <span style={{
                  width: 26, height: 26, borderRadius: '7px', flexShrink: 0,
                  background: isOpen ? '#2563eb' : '#f1f5f9',
                  color: isOpen ? '#fff' : '#64748b',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.75rem', fontWeight: 700,
                }}>{n}</span>

                <span style={{ fontWeight: 600, color: '#1e293b', fontSize: '0.9375rem' }}>
                  {ordinal(n)}
                </span>

                <span style={{ fontSize: '0.8125rem', color: '#94a3b8' }}>
                  — <strong style={{ color: '#475569' }}>{delayVal}h</strong>
                </span>

                {/* Badge "nouveau" pour les relances > 3 non encore sauvegardées */}
                {n > 3 && !getCfg(n) && (
                  <span style={{ padding: '2px 8px', borderRadius: '99px', background: '#fef9c3', color: '#854d0e', fontSize: '0.7rem', fontWeight: 600 }}>
                    Nouveau
                  </span>
                )}

                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" style={{ marginLeft: 'auto', transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>

              {/* Bouton supprimer — uniquement à partir de la 4ème relance */}
              {canDelete && (
                <button
                  onClick={() => setConfirmDel(n)}
                  title={`Supprimer la ${ordinal(n)}`}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    width: 32, height: 32, borderRadius: '8px', flexShrink: 0,
                    background: '#fef2f2', border: '1px solid #fecaca',
                    color: '#ef4444', cursor: 'pointer',
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
                    <path d="M10 11v6"/><path d="M14 11v6"/>
                  </svg>
                </button>
              )}
            </div>

            {/* Corps accordéon */}
            {isOpen && (
              <div style={{ padding: '4px 24px 24px' }}>

                {/* Délai */}
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', marginBottom: '20px', padding: '14px 16px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: '#475569', marginBottom: '6px' }} htmlFor={`delay-${typeTransport}-${n}`}>
                      Délai avant envoi (heures)
                    </label>
                    <input
                      id={`delay-${typeTransport}-${n}`}
                      type="number" min={1}
                      value={delayVal}
                      onChange={e => setDelays(p => ({ ...p, [n]: parseInt(e.target.value, 10) || 1 }))}
                      style={{ width: '120px', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '0.875rem', color: '#0f172a' }}
                    />
                  </div>
                  <button
                    onClick={() => saveDelay(n)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '8px', background: '#2563eb', color: '#fff', border: 'none', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer' }}
                  >
                    {success[`d${n}`]
                      ? <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg> Sauvegardé</>
                      : 'Sauvegarder'}
                  </button>
                  {errors[`d${n}`] && <span style={{ fontSize: '0.8125rem', color: '#dc2626' }}>{errors[`d${n}`]}</span>}
                </div>

                {/* Template */}
                <div style={{ marginBottom: '4px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <h4 style={{ fontWeight: 600, fontSize: '0.875rem', color: '#334155', margin: 0 }}>Template email</h4>
                    {getTpl(n) && !editingTpl[n] && (
                      <button
                        onClick={() => setEditingTpl(p => ({ ...p, [n]: true }))}
                        title="Modifier le template"
                        style={{ width: 32, height: 32, borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                          <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                      </button>
                    )}
                  </div>

                  {/* Mode lecture — template existant et pas en édition */}
                  {getTpl(n) && !editingTpl[n] ? (
                    <div style={{ padding: '14px 16px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>
                        <span style={{ fontWeight: 600, color: '#374151' }}>Sujet : </span>
                        {tpl.sujet || <em style={{ color: '#94a3b8' }}>Non défini</em>}
                      </div>
                      <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>
                        <span style={{ fontWeight: 600, color: '#374151' }}>Corps : </span>
                        <span style={{ color: '#16a34a' }}>✓ Template configuré</span>
                      </div>
                    </div>
                  ) : (
                    /* Mode édition */
                    <>
                      <TemplateEditor
                        sujet={tpl.sujet}
                        corpsHtml={tpl.corpsHtml}
                        onChange={(sujet, corpsHtml) => setTplData(p => ({ ...p, [n]: { sujet, corpsHtml } }))}
                      />
                      {errors[`t${n}`] && <p style={{ fontSize: '0.8125rem', color: '#dc2626', marginTop: '6px' }}>{errors[`t${n}`]}</p>}
                      <div style={{ display: 'flex', gap: '8px', marginTop: '14px' }}>
                        {getTpl(n) && (
                          <button
                            type="button"
                            onClick={() => setEditingTpl(p => ({ ...p, [n]: false }))}
                            style={{ height: '36px', padding: '0 14px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', color: '#64748b', fontSize: '0.8125rem', fontWeight: 500, cursor: 'pointer' }}
                          >
                            Annuler
                          </button>
                        )}
                        <button
                          onClick={() => saveTpl(n)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '8px', background: '#16a34a', color: '#fff', border: 'none', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer' }}
                        >
                          {success[`t${n}`]
                            ? <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>Sauvegardé</>
                            : <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>Sauvegarder le template</>
                          }
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Dialog confirmation suppression */}
      <ConfirmDialog
        open={confirmDel !== null}
        message={`Supprimer la ${ordinal(confirmDel ?? 4)} pour le transport ${typeTransport} ? Cette action est irréversible.`}
        onConfirm={() => confirmDel !== null && confirmRemove(confirmDel)}
        onCancel={() => setConfirmDel(null)}
      />
    </div>
  );
}
