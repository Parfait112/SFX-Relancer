'use server';

import sql from 'mssql';
import { relayConfigSchema, type RelayConfigInput } from '../lib/validations';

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

export type RelayConfigRow = {
  id: number;
  type_transport: string;
  numero_relance: number;
  delai_heures: number;
};

export async function getRelayConfigs(): Promise<RelayConfigRow[]> {
  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getWebPool().connect();
    const result = await pool.request().query<RelayConfigRow>(
      'SELECT id, type_transport, numero_relance, delai_heures FROM relay_configs'
    );
    return result.recordset;
  } finally {
    await pool?.close();
  }
}

export async function upsertRelayConfig(data: RelayConfigInput): Promise<{ error?: string }> {
  const parsed = relayConfigSchema.safeParse(data);
  if (!parsed.success) return { error: 'Délai invalide : doit être un entier positif' };

  const { type_transport, numero_relance, delai_heures } = parsed.data;
  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getWebPool().connect();
    const existing = await pool.request()
      .input('type_transport', sql.NVarChar, type_transport)
      .input('numero_relance', sql.Int, numero_relance)
      .query('SELECT id FROM relay_configs WHERE type_transport=@type_transport AND numero_relance=@numero_relance');

    if (existing.recordset.length > 0) {
      await pool.request()
        .input('delai_heures', sql.Int, delai_heures)
        .input('type_transport', sql.NVarChar, type_transport)
        .input('numero_relance', sql.Int, numero_relance)
        .query('UPDATE relay_configs SET delai_heures=@delai_heures, updated_at=GETDATE() WHERE type_transport=@type_transport AND numero_relance=@numero_relance');
    } else {
      await pool.request()
        .input('type_transport', sql.NVarChar, type_transport)
        .input('numero_relance', sql.Int, numero_relance)
        .input('delai_heures', sql.Int, delai_heures)
        .query('INSERT INTO relay_configs (type_transport, numero_relance, delai_heures, updated_at) VALUES (@type_transport, @numero_relance, @delai_heures, GETDATE())');
    }
    return {};
  } finally {
    await pool?.close();
  }
}
