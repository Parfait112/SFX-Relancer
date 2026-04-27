import { prisma } from './prisma'

export type BrainOpxCotation = {
  cotation_id: string
  libelle: string
  code_client: string
  nom_client: string
  email_client: string
  date_transmission: Date
  type_transport: string
}

type BrainOpxRow = {
  quotation_id: string
  libelle: string
  client_code: string
  nom_client: string
  client_email: string
  transmission_date: Date
  transport_type: string
}

export async function getCotationsEnAttente(): Promise<BrainOpxCotation[]> {
  const db = process.env.BRAINOPX_DATABASE ?? 'BopxFMT'
  const rows = await prisma.$queryRawUnsafe<BrainOpxRow[]>(`
    SELECT
      quotation_id,
      libelle,
      client_code,
      nom_client,
      client_email,
      transmission_date,
      transport_type
    FROM [${db}].[dbo].[v_sfx_active_quotations]
  `)
  return rows.map(r => ({
    cotation_id: r.quotation_id,
    libelle: r.libelle,
    code_client: r.client_code,
    nom_client: r.nom_client,
    email_client: r.client_email,
    date_transmission: r.transmission_date,
    type_transport: r.transport_type,
  }))
}
