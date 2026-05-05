'use client'

import { useState, useTransition } from 'react'
import { updateWorkerInterval, type WorkerConfigRow } from '../actions/worker'
import type { RelayConfigRow } from '../actions/relay-config'

type Props = {
  initialConfigs: WorkerConfigRow[]
  relayConfigs: RelayConfigRow[]
}

const SERVICE_META: Record<string, { label: string; description: string; color: string; icon: React.ReactNode }> = {
  sync: {
    label: 'Synchronisation',
    description: 'Récupère les cotations depuis BrainOpx et synchronise les statuts (approuvé/en attente).',
    color: '#6366f1',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
        <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
      </svg>
    ),
  },
  'relance-1': {
    label: 'Relance N°1',
    description: 'Envoie la 1ère relance à tous les clients (Aérien, Maritime, Route) dont la cotation est en attente.',
    color: '#0ea5e9',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
      </svg>
    ),
  },
  'relance-2': {
    label: 'Relance N°2',
    description: 'Envoie la 2ème relance à tous les clients (Aérien, Maritime, Route) n\'ayant pas répondu à la 1ère.',
    color: '#f59e0b',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
      </svg>
    ),
  },
  'relance-3': {
    label: 'Relance N°3',
    description: 'Envoie la 3ème et dernière relance à tous les clients (Aérien, Maritime, Route).',
    color: '#ef4444',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
      </svg>
    ),
  },
}

type Tab = 'services' | 'parametres' | 'relances'

export default function WorkerDashboard({ initialConfigs, relayConfigs }: Props) {
  const [configs, setConfigs] = useState(initialConfigs)
  const [tab, setTab] = useState<Tab>('services')
  const [intervals, setIntervals] = useState<Record<string, number>>(
    Object.fromEntries(initialConfigs.map(c => [c.service, c.intervalle_minutes]))
  )
  const [pending, startTransition] = useTransition()
  const [savedInterval, setSavedInterval] = useState<Record<string, boolean>>({})

  async function handleAction(service: string, action: 'start' | 'stop') {
    const res = await fetch(`/api/worker/${service}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    })
    const data = await res.json() as { statut: string; pid?: number }
    setConfigs(prev => prev.map(c =>
      c.service === service ? { ...c, statut: data.statut, pid: data.pid ?? null } : c
    ))
  }

  function saveInterval(service: string) {
    startTransition(async () => {
      await updateWorkerInterval(service, intervals[service] ?? 30)
      setSavedInterval(p => ({ ...p, [service]: true }))
      setTimeout(() => setSavedInterval(p => ({ ...p, [service]: false })), 2500)
    })
  }

  return (
    <div>
      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', background: '#f1f5f9', borderRadius: '10px', padding: '4px', width: 'fit-content' }}>
        {([
          { key: 'services', label: 'Services' },
          { key: 'parametres', label: 'Paramètres' },
          { key: 'relances', label: 'Règles de relance' },
        ] as { key: Tab; label: string }[]).map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              padding: '7px 18px', borderRadius: '7px', border: 'none', cursor: 'pointer',
              fontWeight: 600, fontSize: '0.875rem',
              background: tab === t.key ? '#fff' : 'transparent',
              color: tab === t.key ? '#0f172a' : '#64748b',
              boxShadow: tab === t.key ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
              transition: 'all 0.15s',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab: Services */}
      {tab === 'services' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
          {configs.map(cfg => {
            const meta = SERVICE_META[cfg.service]
            const isRunning = cfg.statut === 'running'
            return (
              <div key={cfg.service} style={{
                background: '#fff', borderRadius: '14px',
                border: `1px solid ${isRunning ? '#bbf7d0' : '#e2e8f0'}`,
                padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                transition: 'border-color 0.2s',
              }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: 40, height: 40, borderRadius: '10px', background: `${meta.color}18`, color: meta.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {meta.icon}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#0f172a' }}>{meta.label}</div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '2px' }}>
                        Intervalle : {cfg.intervalle_minutes} min
                      </div>
                    </div>
                  </div>
                  {/* Status badge */}
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: '5px',
                    padding: '3px 10px', borderRadius: '99px', fontSize: '0.75rem', fontWeight: 600,
                    background: isRunning ? '#dcfce7' : '#f1f5f9',
                    color: isRunning ? '#16a34a' : '#94a3b8',
                  }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: isRunning ? '#16a34a' : '#cbd5e1', display: 'inline-block', animation: isRunning ? 'pulse 2s infinite' : 'none' }} />
                    {isRunning ? 'En cours' : 'Arrêté'}
                  </span>
                </div>

                <p style={{ fontSize: '0.8125rem', color: '#64748b', marginBottom: '16px', lineHeight: 1.5 }}>
                  {meta.description}
                </p>

                {cfg.pid && (
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '12px' }}>
                    PID : {cfg.pid}
                  </div>
                )}

                {/* Actions */}
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => handleAction(cfg.service, 'start')}
                    disabled={isRunning}
                    style={{
                      flex: 1, padding: '8px', borderRadius: '8px', border: 'none',
                      background: isRunning ? '#f1f5f9' : '#16a34a',
                      color: isRunning ? '#94a3b8' : '#fff',
                      fontWeight: 600, fontSize: '0.8125rem', cursor: isRunning ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                    }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                    Démarrer
                  </button>
                  <button
                    onClick={() => handleAction(cfg.service, 'stop')}
                    disabled={!isRunning}
                    style={{
                      flex: 1, padding: '8px', borderRadius: '8px', border: 'none',
                      background: !isRunning ? '#f1f5f9' : '#dc2626',
                      color: !isRunning ? '#94a3b8' : '#fff',
                      fontWeight: 600, fontSize: '0.8125rem', cursor: !isRunning ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                    }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>
                    Arrêter
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Tab: Paramètres */}
      {tab === 'parametres' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {configs.map(cfg => {
            const meta = SERVICE_META[cfg.service]
            return (
              <div key={cfg.service} style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '18px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ width: 36, height: 36, borderRadius: '9px', background: `${meta.color}18`, color: meta.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {meta.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#0f172a', marginBottom: '2px' }}>{meta.label}</div>
                  <div style={{ fontSize: '0.8125rem', color: '#94a3b8' }}>Intervalle d&apos;exécution</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="number" min={1}
                    value={intervals[cfg.service] ?? 30}
                    onChange={e => setIntervals(p => ({ ...p, [cfg.service]: parseInt(e.target.value, 10) || 1 }))}
                    style={{ width: '80px', padding: '7px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '0.875rem', textAlign: 'center' }}
                  />
                  <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>min</span>
                  <button
                    onClick={() => saveInterval(cfg.service)}
                    disabled={pending}
                    style={{ padding: '7px 14px', borderRadius: '8px', border: 'none', background: savedInterval[cfg.service] ? '#16a34a' : '#0f172a', color: '#fff', fontWeight: 600, fontSize: '0.8125rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    {savedInterval[cfg.service]
                      ? <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>Sauvegardé</>
                      : 'Sauvegarder'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Tab: Règles de relance */}
      {tab === 'relances' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {([
            { service: 'relance-1', num: 1 },
            { service: 'relance-2', num: 2 },
            { service: 'relance-3', num: 3 },
          ]).map(({ service, num }) => {
            const meta = SERVICE_META[service]
            return (
              <div key={service} style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                <div style={{ padding: '14px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: 32, height: 32, borderRadius: '8px', background: `${meta.color}18`, color: meta.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {meta.icon}
                  </div>
                  <span style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#0f172a' }}>{meta.label}</span>
                </div>
                <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(['Aérien', 'Maritime', 'Route'] as const).map(transport => {
                    const cfgFr = relayConfigs.find(c => c.type_transport === transport && c.numero_relance === num && c.langue === 'fr')
                    const cfgEn = relayConfigs.find(c => c.type_transport === transport && c.numero_relance === num && c.langue === 'en')
                    return (
                      <div key={transport} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px', borderRadius: '9px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                        <span style={{ flex: 1, fontSize: '0.875rem', color: '#334155', fontWeight: 600 }}>{transport}</span>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          {cfgFr ? (
                            <span style={{ padding: '2px 10px', borderRadius: '99px', background: '#dbeafe', color: '#1d4ed8', fontSize: '0.75rem', fontWeight: 600 }}>
                              FR — {cfgFr.delai_heures}h
                            </span>
                          ) : (
                            <span style={{ padding: '2px 10px', borderRadius: '99px', background: '#fef9c3', color: '#854d0e', fontSize: '0.75rem', fontWeight: 600 }}>FR — N/C</span>
                          )}
                          {cfgEn ? (
                            <span style={{ padding: '2px 10px', borderRadius: '99px', background: '#dcfce7', color: '#15803d', fontSize: '0.75rem', fontWeight: 600 }}>
                              EN — {cfgEn.delai_heures}h
                            </span>
                          ) : (
                            <span style={{ padding: '2px 10px', borderRadius: '99px', background: '#fef9c3', color: '#854d0e', fontSize: '0.75rem', fontWeight: 600 }}>EN — N/C</span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }`}</style>
    </div>
  )
}
