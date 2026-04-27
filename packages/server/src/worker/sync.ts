import { prisma } from '../db/prisma'
import type { BrainOpxCotation } from '../db/brainopx'

export async function syncStatuts(brainopxCotations: BrainOpxCotation[]): Promise<void> {
  const brainopxIds = brainopxCotations.map(c => c.cotation_id)

  await prisma.quotation.updateMany({
    where: {
      statut: 'pending',
      cotation_id: { notIn: brainopxIds },
    },
    data: { statut: 'approved' },
  })

  for (const cotation of brainopxCotations) {
    await prisma.quotation.upsert({
      where: { cotation_id: cotation.cotation_id },
      update: {},
      create: {
        cotation_id: cotation.cotation_id,
        code_client: cotation.code_client,
        nom_client: cotation.nom_client,
        libele_cotation: cotation.libelle,
        email_client: cotation.email_client,
        type_transport: cotation.type_transport,
        date_transmission: cotation.date_transmission,
        statut: 'pending',
        compteur_relances: 0,
      },
    })
  }
}
