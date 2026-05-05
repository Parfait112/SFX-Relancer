import { getCotationsEnAttente } from '../db/brainopx'
import { createAuditLog } from '../db/web'
import { syncStatuts } from './sync'

export async function runSyncCycle(): Promise<void> {
  try {
    const cotations = await getCotationsEnAttente()
    await syncStatuts(cotations)
    console.log(`[sync] ${cotations.length} cotations synchronisées`)
  } catch (error) {
    await createAuditLog({
      cotation_id: 'SYSTEM',
      client_email: '',
      type_transport: '',
      numero_relance: 0,
      statut: 'error',
      message_erreur: (error as Error).message,
    })
    console.error('[sync] erreur:', error)
  }
}
