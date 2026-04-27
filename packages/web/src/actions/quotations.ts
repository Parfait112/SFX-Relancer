'use server';

import sql from 'mssql';


export type QuotationRow = {
  id: number;
  cotation_id: string;
  libele_cotation: string;
  code_client: string;
  nom_client: string;
  email_client: string;
  type_transport: string;
  date_transmission: Date;
  statut: string;
  compteur_relances: number;
  date_derniere_relance: Date | null;
  created_at: Date;
};

function getWorkerPool(): sql.ConnectionPool {
  return new sql.ConnectionPool({
    server: process.env.DB_WORKER_SERVER!,
    port: parseInt(process.env.DB_WORKER_PORT ?? '1433', 10),
    database: process.env.DB_WORKER_DATABASE!,
    user: process.env.DB_WORKER_USER!,
    password: process.env.DB_WORKER_PASSWORD!,
    options: { encrypt: false, trustServerCertificate: true },
  });
}

export async function getQuotations(filters?: {
  statut?: string;
  type_transport?: string;
}): Promise<QuotationRow[]> {
  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getWorkerPool().connect();
    let query = 'SELECT id, cotation_id, libele_cotation, code_client, nom_client, email_client, type_transport, date_transmission, statut, compteur_relances, date_derniere_relance, created_at FROM quotations WHERE 1=1';
    const request = pool.request();

    if (filters?.statut) {
      query += ' AND statut = @statut';
      request.input('statut', sql.NVarChar, filters.statut);
    }
    if (filters?.type_transport) {
      query += ' AND type_transport = @type_transport';
      request.input('type_transport', sql.NVarChar, filters.type_transport);
    }

    query += ' ORDER BY created_at DESC';
    const result = await request.query<QuotationRow>(query);
    return result.recordset;
  } finally {
    await pool?.close();
  }
}
