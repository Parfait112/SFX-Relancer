import sql from 'mssql'

const pool = new sql.ConnectionPool({
  server: process.env.BRAINOPX_SERVER!,
  port: parseInt(process.env.BRAINOPX_PORT ?? '1433', 10),
  database: process.env.BRAINOPX_DATABASE!,
  user: process.env.BRAINOPX_USER!,
  password: process.env.BRAINOPX_PASSWORD!,
  options: { encrypt: false, trustServerCertificate: true },
})

let poolConnected = false

async function getPool(): Promise<sql.ConnectionPool> {
  if (!poolConnected) {
    await pool.connect()
    poolConnected = true
  }
  return pool
}

export type BrainOpxCotation = {
  cotation_id: string
  libelle: string
  code_client: string
  nom_client:string
  email_client: string
  date_transmission: Date
  type_transport: string
}

type BrainOpxRow = {
  cotation_id: string
  libelle: string
  code_client: string
  nom_client:string
  email_client: string
  date_transmission: Date
  type_transport: string
}

export async function getCotationsEnAttente(): Promise<BrainOpxCotation[]> {
  const p = await getPool()
  const result = await p.request().query<BrainOpxRow>(`
    SELECT
      tn_Pieces.[Num Piece]                AS cotation_id,
      tn_Pieces.[Libelle Compta]           AS libelle,
      tn_Pieces_Ventes.Client              AS code_client,
      tn_Clients.[Emails]                  AS email_client,
      tn_Pieces_Ventes.[Date Transmission] AS date_transmission,
      CASE
        WHEN tn_Activites.[Libelle Activite] LIKE '%Air%' THEN 'Aérien'
        WHEN tn_Activites.[Libelle Activite] LIKE '%Sea%'
          OR tn_Activites.[Libelle Activite] LIKE '%LCL%' THEN 'Maritime'
        WHEN tn_Activites.[Libelle Activite] LIKE '%Road%'
          OR tn_Activites.[Libelle Activite] LIKE '%Hinterland%'
          OR tn_Activites.[Libelle Activite] LIKE '%Trucking%' THEN 'Route'
        ELSE tn_Activites.[Libelle Activite]
      END                                  AS type_transport
    FROM tn_Pieces
    INNER JOIN tn_Types_Pieces
      ON tn_Pieces.[Type Piece] = tn_Types_Pieces.[Code Type Piece]
    INNER JOIN tn_Agences
      ON tn_Pieces.Agence = tn_Agences.[Code Agence]
    INNER JOIN tn_Pieces_Ventes
      ON tn_Pieces.[Num Piece] = tn_Pieces_Ventes.[Num Piece Vente]
    INNER JOIN tn_Clients
      ON tn_Pieces_Ventes.Client = tn_Clients.[Code Client]
    LEFT JOIN tn_Sous_Dossiers
      ON tn_Pieces_Ventes.[Dossier Reference] = tn_Sous_Dossiers.[Code Sous-Dossier]
    LEFT JOIN tn_Dossiers
      ON tn_Sous_Dossiers.[Dossier] = tn_Dossiers.[Num Dossier]
    LEFT JOIN tn_Types_Dossiers
      ON tn_Dossiers.[Type Dossier] = tn_Types_Dossiers.[Code Type Dossier]
    LEFT JOIN tn_Activites
      ON tn_Types_Dossiers.Activite = tn_Activites.[Code Activite]
    LEFT JOIN tn_Modules_Operations
      ON tn_Activites.[Module Operation] = tn_Modules_Operations.[Code Module]
    WHERE tn_Pieces.[Statut Piece] = 'ECR'
      AND tn_Types_Pieces.[Categorie Piece] = 'E'
      AND tn_Modules_Operations.[Code Module] = 'TRA'
      AND tn_Pieces.Agence = 'FM1'
      AND tn_Pieces.[Verifie] = 1
      AND tn_Pieces_Ventes.[Date Transmission] IS NOT NULL
  `)
  return result.recordset
}

export async function closeBrainOpx(): Promise<void> {
  if (poolConnected) {
    await pool.close()
    poolConnected = false
  }
}
