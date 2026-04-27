'use client';

import { useState } from 'react';
import { updateSmtpConfig, sendTestEmail } from '../../actions/smtp';

interface SmtpFormProps {
  initialConfig: {
    email_expediteur: string;
    password: string;
    host: string;
    port: number;
  } | null;
}

export default function SmtpForm({ initialConfig }: SmtpFormProps) {
  const [editing, setEditing]     = useState(!initialConfig);
  const [email, setEmail]         = useState(initialConfig?.email_expediteur ?? '');
  const [password, setPassword]   = useState('');
  const [host, setHost]           = useState(initialConfig?.host ?? 'smtp.gmail.com');
  const [port, setPort]           = useState(initialConfig?.port ?? 587);
  const [error, setError]         = useState<string | null>(null);
  const [pending, setPending]     = useState(false);

  const [testEmail, setTestEmail]     = useState('');
  const [testPending, setTestPending] = useState(false);
  const [testResult, setTestResult]   = useState<{ ok: boolean; msg: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const result = await updateSmtpConfig({ email_expediteur: email, password, host, port });
    if (result.error) {
      setError(result.error);
    } else {
      setEditing(false);
      setPassword('');
    }
    setPending(false);
  }

  async function handleTest() {
    if (!testEmail) return;
    setTestPending(true);
    setTestResult(null);
    const result = await sendTestEmail(testEmail);
    setTestResult(result.error
      ? { ok: false, msg: result.error }
      : { ok: true, msg: 'Email de test envoyé avec succès.' }
    );
    setTestPending(false);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

      {/* Mode lecture */}
      {!editing && initialConfig && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: 40, height: 40, borderRadius: '10px', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                  <polyline points="22,6 12,13 2,6"/>
                </svg>
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#0f172a' }}>{initialConfig.email_expediteur}</div>
                <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '2px' }}>{initialConfig.host} : {initialConfig.port}</div>
              </div>
            </div>
            <button
              onClick={() => setEditing(true)}
              title="Modifier"
              style={{ width: 36, height: 36, borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
            </button>
          </div>

          {/* Test email en mode lecture */}
          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#374151' }}>Envoyer un email de test</div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input type="email" className="field" placeholder="destinataire@exemple.com" value={testEmail} onChange={e => setTestEmail(e.target.value)} style={{ flex: 1 }} />
              <button type="button" onClick={handleTest} disabled={testPending || !testEmail}
                style={{ height: '42px', padding: '0 16px', borderRadius: '8px', background: '#0f172a', color: '#fff', border: 'none', fontSize: '0.875rem', fontWeight: 600, cursor: testPending || !testEmail ? 'not-allowed' : 'pointer', opacity: !testEmail ? 0.5 : 1, display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
                {testPending
                  ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
                  : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                }
                {testPending ? 'Envoi…' : 'Envoyer'}
              </button>
            </div>
            {testResult && (
              <div style={{ display: 'flex', gap: '8px', padding: '10px 14px', borderRadius: '8px', background: testResult.ok ? '#f0fdf4' : '#fef2f2', border: `1px solid ${testResult.ok ? '#bbf7d0' : '#fecaca'}`, color: testResult.ok ? '#16a34a' : '#dc2626', fontSize: '0.875rem' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
                  {testResult.ok ? <polyline points="20 6 9 17 4 12"/> : <><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></>}
                </svg>
                {testResult.msg}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mode édition */}
      {editing && (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {error && (
            <div role="alert" style={{ display: 'flex', gap: '8px', padding: '12px 14px', borderRadius: '8px', background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', fontSize: '0.875rem' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              {error}
            </div>
          )}

          <div>
            <label className="label" htmlFor="smtp-email">Adresse Gmail expéditrice</label>
            <input id="smtp-email" type="email" className="field" value={email} onChange={e => setEmail(e.target.value)} placeholder="relance@gmail.com" required />
          </div>

          <div>
            <label className="label" htmlFor="smtp-password">
              Mot de passe d&apos;application Google
              {initialConfig && <span style={{ fontWeight: 400, color: '#94a3b8', marginLeft: '6px' }}>(laisser vide pour conserver l&apos;actuel)</span>}
            </label>
            <input id="smtp-password" type="password" className="field" value={password} onChange={e => setPassword(e.target.value)} placeholder="xxxx xxxx xxxx xxxx" autoComplete="new-password" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '12px' }}>
            <div>
              <label className="label" htmlFor="smtp-host">Serveur SMTP</label>
              <input id="smtp-host" type="text" className="field" value={host} onChange={e => setHost(e.target.value)} required />
            </div>
            <div>
              <label className="label" htmlFor="smtp-port">Port</label>
              <input id="smtp-port" type="number" className="field" value={port} onChange={e => setPort(Number(e.target.value))} style={{ width: '90px' }} required />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            {initialConfig && (
              <button type="button" onClick={() => { setEditing(false); setError(null); }}
                style={{ height: '40px', padding: '0 16px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', color: '#64748b', fontSize: '0.875rem', fontWeight: 500, cursor: 'pointer' }}>
                Annuler
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending
                ? <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>Enregistrement…</>
                : <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>Tester &amp; Enregistrer</>
              }
            </button>
          </div>
        </form>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
