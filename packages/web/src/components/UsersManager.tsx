'use client'

import { useState, useTransition } from 'react'
import { createUser, updateUser, deleteUser, forceLogoutUser, type UserRow } from '../actions/users'
import ConfirmDialog from './ui/ConfirmDialog'

type Props = { initialUsers: UserRow[] }

type Modal =
  | { type: 'create' }
  | { type: 'edit'; user: UserRow }
  | { type: 'delete'; user: UserRow }
  | null

export default function UsersManager({ initialUsers }: Props) {
  const [users, setUsers] = useState(initialUsers)
  const [modal, setModal] = useState<Modal>(null)
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function openCreate() {
    setForm({ username: '', password: '' })
    setError(null)
    setModal({ type: 'create' })
  }

  function openEdit(user: UserRow) {
    setForm({ username: user.username, password: '' })
    setError(null)
    setModal({ type: 'edit', user })
  }

  function handleSave() {
    setError(null)
    startTransition(async () => {
      if (modal?.type === 'create') {
        const r = await createUser(form.username, form.password)
        if (r.error) { setError(r.error); return }
        const res = await fetch('/api/users')
        const data = await res.json()
        setUsers(data)
      } else if (modal?.type === 'edit') {
        const r = await updateUser(modal.user.id, form.username, form.password || undefined)
        if (r.error) { setError(r.error); return }
        setUsers(u => u.map(x => x.id === modal.user.id ? { ...x, username: form.username } : x))
      }
      setModal(null)
    })
  }

  function handleDelete(user: UserRow) {
    startTransition(async () => {
      await deleteUser(user.id)
      setUsers(u => u.filter(x => x.id !== user.id))
      setModal(null)
    })
  }

  function handleForceLogout(id: number) {
    startTransition(async () => {
      await forceLogoutUser(id)
      setUsers(u => u.map(x => x.id === id ? { ...x, is_active: false } : x))
    })
  }

  return (
    <>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
        <button
          onClick={openCreate}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', padding: '9px 18px', borderRadius: '9px', background: '#0f172a', color: '#fff', border: 'none', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer' }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Nouvel utilisateur
        </button>
      </div>

      {/* Table */}
      <div style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              {['Utilisateur', 'Rôle', 'Créé le', 'Statut', 'Actions'].map(col => (
                <th key={col} style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 600, color: '#64748b', fontSize: '0.8125rem' }}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: '48px', textAlign: 'center', color: '#94a3b8' }}>Aucun utilisateur système</td></tr>
            ) : users.map((user, i) => (
              <tr key={user.id} style={{ borderBottom: i < users.length - 1 ? '1px solid #f8fafc' : 'none' }}>
                <td style={{ padding: '12px 16px', fontWeight: 600, color: '#0f172a' }}>{user.username}</td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ padding: '3px 10px', borderRadius: '99px', background: '#f1f5f9', color: '#475569', fontSize: '0.8125rem', fontWeight: 500 }}>
                    {user.role}
                  </span>
                </td>
                <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '0.8125rem' }}>
                  {new Date(user.created_at).toLocaleDateString('fr-FR')}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.8125rem', fontWeight: 500, color: user.is_active ? '#16a34a' : '#94a3b8' }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: user.is_active ? '#16a34a' : '#cbd5e1', display: 'inline-block' }} />
                    {user.is_active ? 'Connecté' : 'Déconnecté'}
                  </span>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button onClick={() => openEdit(user)} title="Modifier" style={{ width: 30, height: 30, borderRadius: '7px', border: '1px solid #e2e8f0', background: '#fff', color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    {user.is_active ? (
                      <button onClick={() => handleForceLogout(user.id)} title="Forcer déconnexion" style={{ width: 30, height: 30, borderRadius: '7px', border: '1px solid #fde68a', background: '#fefce8', color: '#ca8a04', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                      </button>
                    ) : (<div></div> )}
                    <button onClick={() => setModal({ type: 'delete', user })} title="Supprimer" style={{ width: 30, height: 30, borderRadius: '7px', border: '1px solid #fecaca', background: '#fef2f2', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal create/edit */}
      {(modal?.type === 'create' || modal?.type === 'edit') && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: '24px' }}>
          <div style={{ background: '#fff', borderRadius: '16px', padding: '28px', maxWidth: '420px', width: '100%', boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
            <h3 style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a', marginBottom: '20px' }}>
              {modal.type === 'create' ? 'Nouvel utilisateur' : 'Modifier l\'utilisateur'}
            </h3>

            {error && (
              <div style={{ padding: '10px 14px', borderRadius: '8px', background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', fontSize: '0.875rem', marginBottom: '16px' }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: '#475569', marginBottom: '6px' }}>
                  Nom d&apos;utilisateur
                </label>
                <input
                  type="text"
                  value={form.username}
                  onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem', boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: '#475569', marginBottom: '6px' }}>
                  Mot de passe {modal.type === 'edit' && <span style={{ color: '#94a3b8', fontWeight: 400 }}>(laisser vide pour ne pas changer)</span>}
                </label>
                <input
                  type="password"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem', boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
              <button onClick={() => setModal(null)} style={{ flex: 1, padding: '10px', borderRadius: '9px', border: '1px solid #e2e8f0', background: '#f8fafc', color: '#475569', fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer' }}>
                Annuler
              </button>
              <button onClick={handleSave} disabled={pending} style={{ flex: 1, padding: '10px', borderRadius: '9px', border: 'none', background: '#0f172a', color: '#fff', fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer' }}>
                {pending ? 'Enregistrement…' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm delete */}
      <ConfirmDialog
        open={modal?.type === 'delete'}
        message={`Supprimer l'utilisateur "${modal?.type === 'delete' ? modal.user.username : ''}" ? Cette action est irréversible.`}
        onConfirm={() => modal?.type === 'delete' && handleDelete(modal.user)}
        onCancel={() => setModal(null)}
      />
    </>
  )
}
