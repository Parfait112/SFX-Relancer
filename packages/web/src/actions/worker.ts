'use server'

import sql from 'mssql'

function getWebPool(): sql.ConnectionPool {
  return new sql.ConnectionPool({
    server: process.env.DB_WEB_SERVER!,
    port: parseInt(process.env.DB_WEB_PORT ?? '1433', 10),
    database: process.env.DB_WEB_DATABASE!,
    user: process.env.DB_WEB_USER!,
    password: process.env.DB_WEB_PASSWORD!,
    options: { encrypt: false, trustServerCertificate: true },
  })
}

export type WorkerConfigRow = {
  id: number
  service: string
  statut: string
  intervalle_minutes: number
  pid: number | null
}

export async function getWorkerConfigs(): Promise<WorkerConfigRow[]> {
  let pool: sql.ConnectionPool | null = null
  try {
    pool = await getWebPool().connect()
    const result = await pool.request().query<WorkerConfigRow>(
      'SELECT id, service, statut, intervalle_minutes, pid FROM worker_configs ORDER BY id'
    )
    return result.recordset
  } finally {
    await pool?.close()
  }
}

export async function updateWorkerInterval(service: string, intervalle_minutes: number): Promise<void> {
  let pool: sql.ConnectionPool | null = null
  try {
    pool = await getWebPool().connect()
    await pool.request()
      .input('intervalle_minutes', sql.Int, intervalle_minutes)
      .input('service', sql.NVarChar, service)
      .query('UPDATE worker_configs SET intervalle_minutes=@intervalle_minutes, updated_at=GETDATE() WHERE service=@service')
  } finally {
    await pool?.close()
  }
}
