import { prisma } from '../db/prisma'
import type { RelayConfigRow, EmailTemplateRow, SmtpConfigRow } from '../db/web'
import { createAuditLog } from '../db/web'
import { sendEmail } from '../mailer/send'
import { substituteVariables } from './template'
import type { Quotation } from '../generated/prisma'

export async function traiterRelance(
  quotation: Quotation,
  configs: RelayConfigRow[],
  templates: EmailTemplateRow[],
  smtp: SmtpConfigRow
): Promise<void> {
  const numero_prochain = quotation.compteur_relances + 1

  if (numero_prochain > 3) {
    await prisma.quotation.update({
      where: { cotation_id: quotation.cotation_id },
      data: { statut: 'stopped' },
    })
    return
  }

  const langueActive = configs.find(
    c => c.type_transport === quotation.type_transport
  )?.langue_active ?? 'fr'

  const config = configs.find(
    c => c.type_transport === quotation.type_transport
      && c.numero_relance === numero_prochain
      && c.langue === langueActive
  )

  if (!config) {
    await createAuditLog({
      cotation_id: quotation.cotation_id,
      client_email: quotation.email_client,
      type_transport: quotation.type_transport,
      numero_relance: numero_prochain,
      statut: 'error',
      message_erreur: 'Config relance introuvable',
    })
    return
  }

  const reference = quotation.date_derniere_relance ?? quotation.date_transmission
  const heures_ecoulees = (Date.now() - reference.getTime()) / 3600000

  if (heures_ecoulees < config.delai_heures) {
    return
  }

  const template = templates.find(
    t => t.type_transport === quotation.type_transport
      && t.numero_relance === numero_prochain
      && t.langue === langueActive
  )

  if (!template) {
    await createAuditLog({
      cotation_id: quotation.cotation_id,
      client_email: quotation.email_client,
      type_transport: quotation.type_transport,
      numero_relance: numero_prochain,
      statut: 'error',
      message_erreur: 'Template introuvable',
    })
    return
  }

  const vars = {
    nom_client: quotation.code_client,
    numero_cotation: quotation.cotation_id,
    libelle_cotation: quotation.libele_cotation ?? '',
    date_transmission: quotation.date_transmission.toLocaleDateString('fr-FR'),
    type_transport: quotation.type_transport,
    numero_relance: String(numero_prochain),
  }

  const sujet = substituteVariables(template.sujet, vars)
  const corps = substituteVariables(template.corps_html, vars)

  try {
    await sendEmail(smtp, quotation.email_client, sujet, corps)
    await prisma.quotation.update({
      where: { cotation_id: quotation.cotation_id },
      data: { compteur_relances: numero_prochain, date_derniere_relance: new Date() },
    })
    await createAuditLog({
      cotation_id: quotation.cotation_id,
      client_email: quotation.email_client,
      type_transport: quotation.type_transport,
      numero_relance: numero_prochain,
      statut: 'success',
    })
  } catch (error) {
    await createAuditLog({
      cotation_id: quotation.cotation_id,
      client_email: quotation.email_client,
      type_transport: quotation.type_transport,
      numero_relance: numero_prochain,
      statut: 'error',
      message_erreur: (error as Error).message,
    })
  }
}
