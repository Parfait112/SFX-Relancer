import { getSessionRole } from '../../../lib/auth'
import { getWorkerConfigs } from '../../../actions/worker'
import { getRelayConfigs } from '../../../actions/relay-config'
import AccessDenied from '../../../components/ui/AccessDenied'
import WorkerDashboard from '../../../components/WorkerDashboard'

export default async function WorkerPage() {
  const role = await getSessionRole()
  if (role !== 'admin') return <AccessDenied />

  const [configs, relayConfigs] = await Promise.all([
    getWorkerConfigs(),
    getRelayConfigs(),
  ])

  return (
    <div style={{ maxWidth: '1100px' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
          Gestion des workers
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.875rem', marginTop: '4px' }}>
          Démarrez, arrêtez et configurez les services de relance.
        </p>
      </div>
      <WorkerDashboard initialConfigs={configs} relayConfigs={relayConfigs} />
    </div>
  )
}
