import { getCotationsEnAttente } from '../db/brainopx'
import { getSmtpConfig, getRelayConfigs, getEmailTemplate, createAuditLog } from '../db/web'
import { prisma } from '../db/prisma'
import { syncStatuts } from './sync'
import { traiterRelance } from './relance'

export async function runCycle(): Promise<void> {
  try {
    // 1. Récupérer les cotations BrainOpx et synchroniser — toujours, même sans SMTP
    let cotationsBrainOpx
    try {
      cotationsBrainOpx = await getCotationsEnAttente()
      console.log(`[CYCLE] ${cotationsBrainOpx.length} cotation(s) récupérée(s) depuis BrainOpx`)
    } catch (error) {
      console.error('[CYCLE] Erreur BrainOpx:', (error as Error).message)
      await createAuditLog({
        cotation_id: 'SYSTEM',
        client_email: '',
        type_transport: '',
        numero_relance: 0,
        statut: 'error',
        message_erreur: (error as Error).message,
      })
      return
    }

    await syncStatuts(cotationsBrainOpx)
    console.log('[CYCLE] Synchronisation des statuts terminée')

    // 2. Envoi des relances — seulement si SMTP configuré
    const smtp = await getSmtpConfig()
    if (!smtp) {
      console.warn('[CYCLE] SMTP non configuré — synchronisation effectuée, envois ignorés')
      return
    }

    const relayConfigs = await getRelayConfigs()
    const allTemplates = await Promise.all(
      ['Aérien', 'Maritime', 'Route'].flatMap(type =>
        [1, 2, 3].flatMap(num =>
          ['fr', 'en'].map(lang => getEmailTemplate(type, num, lang))
        )
      )
    )
    const templates = allTemplates.filter((t): t is NonNullable<typeof t> => t !== null)

    const pendingQuotations = await prisma.quotation.findMany({
      where: { statut: 'pending' },
    })

    console.log(`[CYCLE] ${pendingQuotations.length} cotation(s) pending à traiter`)

    for (const quotation of pendingQuotations) {
      await traiterRelance(quotation, relayConfigs, templates, smtp)
    }
  } catch (error) {
    console.error('[CYCLE] Erreur cycle worker:', error)
  }
}
