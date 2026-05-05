'use client';

import { useState } from 'react';
import { login, forceLogin } from '../../actions/auth';

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [savedCredentials, setSavedCredentials] = useState<{ username: string; password: string } | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const form = e.currentTarget;
    const username = (form.elements.namedItem('username') as HTMLInputElement).value;
    const password = (form.elements.namedItem('password') as HTMLInputElement).value;
    const result = await login(username, password);
    if (result.error === 'SESSION_ACTIVE') {
      setSavedCredentials({ username, password });
      setShowModal(true);
      setPending(false);
    } else if (result.error) {
      setError(result.error);
      setPending(false);
    } else {
      window.location.href = '/dashboard';
    }
  }

  async function handleForceLogin() {
    if (!savedCredentials) return;
    setPending(true);
    setShowModal(false);
    const result = await forceLogin(savedCredentials.username, savedCredentials.password);
    if (result.error) {
      setError(result.error);
      setPending(false);
    } else {
      window.location.href = '/dashboard';
    }
  }

  return (
    <main style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)',
      padding: '24px',
    }}>
      <div style={{ width: '100%', maxWidth: '400px' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 56, height: 56, borderRadius: '14px',
            background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)',
            marginBottom: '16px',
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.81a19.79 19.79 0 01-3.07-8.67A2 2 0 012 .84h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 8.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/>
            </svg>
          </div>
          <h1 style={{ color: '#fff', fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
            Relance Client
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.875rem', marginTop: '4px' }}>
            Plateforme de gestion des relances
          </p>
        </div>

        <div style={{ background: '#fff', borderRadius: '16px', padding: '32px', boxShadow: '0 20px 60px rgba(0,0,0,0.25)' }}>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#0f172a', marginBottom: '24px' }}>
            Connexion
          </h2>

          {error && (
            <div role="alert" style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '10px 14px', borderRadius: '8px',
              background: '#fef2f2', border: '1px solid #fecaca',
              color: '#dc2626', fontSize: '0.875rem', marginBottom: '20px',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label className="label" htmlFor="username">Nom d&apos;utilisateur</label>
              <input id="username" name="username" type="text" className="field" placeholder="admin" required autoComplete="username" />
            </div>
            <div>
              <label className="label" htmlFor="password">Mot de passe</label>
              <input id="password" name="password" type="password" className="field" placeholder="••••••••" required autoComplete="current-password" />
            </div>
            <button type="submit" className="btn btn-primary" disabled={pending} style={{ width: '100%', padding: '10px', marginTop: '4px', fontSize: '0.9375rem' }}>
              {pending ? (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
                    <path d="M21 12a9 9 0 11-6.219-8.56"/>
                  </svg>
                  Connexion…
                </>
              ) : 'Se connecter'}
            </button>
          </form>
        </div>
      </div>

      {/* Modal session active */}
      {showModal && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.55)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 50, padding: '24px',
        }}>
          <div style={{
            background: '#fff', borderRadius: '16px',
            padding: '32px', maxWidth: '420px', width: '100%',
            boxShadow: '0 24px 64px rgba(0,0,0,0.3)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{ width: 40, height: 40, borderRadius: '10px', background: '#fef9c3', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ca8a04" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                  <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
              </div>
              <h3 style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a', margin: 0 }}>
                Session déjà active
              </h3>
            </div>

            <p style={{ fontSize: '0.9rem', color: '#475569', lineHeight: 1.6, marginBottom: '24px' }}>
              Ce compte est actuellement connecté sur un autre appareil ou navigateur.
              Voulez-vous mettre fin à cette session et vous connecter ici ?
            </p>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => { setShowModal(false); setSavedCredentials(null); }}
                style={{
                  flex: 1, padding: '10px', borderRadius: '9px',
                  border: '1px solid #e2e8f0', background: '#f8fafc',
                  color: '#475569', fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer',
                }}
              >
                Annuler
              </button>
              <button
                onClick={handleForceLogin}
                disabled={pending}
                style={{
                  flex: 1, padding: '10px', borderRadius: '9px',
                  border: 'none', background: '#dc2626',
                  color: '#fff', fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer',
                }}
              >
                {pending ? 'Connexion…' : 'Terminer et se connecter'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </main>
  );
}
