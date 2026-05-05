'use client'

import { useRouter } from 'next/navigation'

export default function AccessDenied() {
  const router = useRouter()

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 50, padding: '24px',
    }}>
      <div style={{
        background: '#fff', borderRadius: '16px',
        padding: '32px', maxWidth: '400px', width: '100%',
        boxShadow: '0 24px 64px rgba(0,0,0,0.25)',
        textAlign: 'center',
      }}>
        <div style={{
          width: 52, height: 52, borderRadius: '14px',
          background: '#fef2f2', display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 16px',
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
            <path d="M7 11V7a5 5 0 0110 0v4"/>
          </svg>
        </div>

        <h3 style={{ fontWeight: 700, fontSize: '1.0625rem', color: '#0f172a', marginBottom: '8px' }}>
          Accès restreint
        </h3>
        <p style={{ fontSize: '0.875rem', color: '#64748b', lineHeight: 1.6, marginBottom: '24px' }}>
          Cette page est réservée aux administrateurs. Vous n&apos;avez pas les droits nécessaires pour y accéder.
        </p>

        <button
          onClick={() => router.push('/dashboard')}
          style={{
            width: '100%', padding: '10px', borderRadius: '9px',
            border: 'none', background: '#0f172a',
            color: '#fff', fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer',
          }}
        >
          Retour au tableau de bord
        </button>
      </div>
    </div>
  )
}
