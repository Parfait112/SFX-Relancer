'use server';

import sql from 'mssql';

export type AuditLogRow = {
  id: number;
  cotation_id: string;
  client_email: string;
  date_envoi: Date;
  type_transport: string;
  numero_relance: number;
  statut: string;
  message_erreur: string | null;
};

function getWebPool(): sql.ConnectionPool {
  return new sql.ConnectionPool({
    server: process.env.DB_WEB_SERVER!,
    port: parseInt(process.env.DB_WEB_PORT ?? '1433', 10),
    database: process.env.DB_WEB_DATABASE!,
    user: process.env.DB_WEB_USER!,
    password: process.env.DB_WEB_PASSWORD!,
    options: { encrypt: false, trustServerCertificate: true },
  });
}

export async function getAuditLogs(filters?: {
  type_transport?: string;
  statut?: string;
  date_debut?: Date;
  date_fin?: Date;
}): Promise<AuditLogRow[]> {
  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getWebPool().connect();
    const request = pool.request();
    let query = 'SELECT id, cotation_id, client_email, date_envoi, type_transport, numero_relance, statut, message_erreur FROM audit_logs WHERE 1=1';

    if (filters?.type_transport) {
      query += ' AND type_transport = @type_transport';
      request.input('type_transport', sql.NVarChar, filters.type_transport);
    }
    if (filters?.statut) {
      query += ' AND statut = @statut';
      request.input('statut', sql.NVarChar, filters.statut);
    }
    if (filters?.date_debut) {
      query += ' AND date_envoi >= @date_debut';
      request.input('date_debut', sql.DateTime, filters.date_debut);
    }
    if (filters?.date_fin) {
      query += ' AND date_envoi <= @date_fin';
      request.input('date_fin', sql.DateTime, filters.date_fin);
    }

    query += ' ORDER BY date_envoi DESC';
    const result = await request.query<AuditLogRow>(query);
    return result.recordset;
  } finally {
    await pool?.close();
  }
}
