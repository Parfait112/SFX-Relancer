import { getSessionRole } from '../../../lib/auth'
import { getUsers } from '../../../actions/users'
import UsersManager from '../../../components/UsersManager'
import AccessDenied from '../../../components/ui/AccessDenied'


export default async function UsersPage() {
  const role = await getSessionRole()
  if (role !== 'admin') return <AccessDenied />

  const users = await getUsers()

  return (
    <div style={{ maxWidth: '900px' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
          Gestion des utilisateurs
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.875rem', marginTop: '4px' }}>
          Créez et gérez les comptes utilisateurs système.
        </p>
      </div>
      <UsersManager initialUsers={users} />
    </div>
  )
}
