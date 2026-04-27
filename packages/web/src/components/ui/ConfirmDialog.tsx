'use client';

interface ConfirmDialogProps {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  open: boolean;
}

export default function ConfirmDialog({ message, onConfirm, onCancel, open }: ConfirmDialogProps) {
  if (!open) return null;
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 50,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)',
      padding: '16px',
    }}>
      <div style={{
        background: '#fff', borderRadius: '14px',
        padding: '28px', maxWidth: '420px', width: '100%',
        boxShadow: '0 24px 64px rgba(0,0,0,0.2)',
      }}>
        <div style={{
          width: 44, height: 44, borderRadius: '10px',
          background: 'var(--red-50)', color: 'var(--red-600)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: '16px',
        }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
        </div>
        <h3 style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--gray-900)', marginBottom: '8px' }}>
          Confirmer la suppression
        </h3>
        <p style={{ color: 'var(--gray-600)', fontSize: '0.875rem', lineHeight: 1.6, marginBottom: '24px' }}>
          {message}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button onClick={onCancel} className="btn btn-ghost">Annuler</button>
          <button onClick={onConfirm} className="btn btn-danger">Supprimer</button>
        </div>
      </div>
    </div>
  );
}
