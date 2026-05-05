import { getSmtpConfig, getRelayConfigs, getEmailTemplate, createAuditLog } from '../db/web'
import { prisma } from '../db/prisma'
import { traiterRelance } from './relance'

export async function runRelanceNumero(numeroRelance: number): Promise<void> {
  try {
    const smtp = await getSmtpConfig()
    if (!smtp) {
      console.error(`[relance-${numeroRelance}] SMTP config introuvable`)
      return
    }

    const relayConfigs = await getRelayConfigs()

    const allTemplates = await Promise.all(
      ['Aérien', 'Maritime', 'Route'].flatMap(type =>
        ['fr', 'en'].map(lang => getEmailTemplate(type, numeroRelance, lang))
      )
    )
    const templates = allTemplates.filter((t): t is NonNullable<typeof t> => t !== null)

    // Cotations pending dont le prochain numéro de relance correspond
    const pendingQuotations = await prisma.quotation.findMany({
      where: {
        statut: 'pending',
        compteur_relances: numeroRelance - 1,
      },
    })

    for (const quotation of pendingQuotations) {
      await traiterRelance(quotation, relayConfigs, templates, smtp)
    }

    console.log(`[relance-${numeroRelance}] ${pendingQuotations.length} cotations traitées`)
  } catch (error) {
    await createAuditLog({
      cotation_id: 'SYSTEM',
      client_email: '',
      type_transport: '',
      numero_relance: numeroRelance,
      statut: 'error',
      message_erreur: (error as Error).message,
    })
    console.error(`[relance-${numeroRelance}] erreur:`, error)
  }
}
