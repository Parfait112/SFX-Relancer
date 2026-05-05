import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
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

export async function GET(): Promise<NextResponse> {
  let pool: sql.ConnectionPool | null = null
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('auth-token')?.value
    if (!token) return NextResponse.json({ valid: false }, { status: 401 })

    pool = await getWebPool().connect()
    const result = await pool
      .request()
      .input('token', sql.NVarChar, token)
      .query<{ id: number }>('SELECT id FROM users WHERE active_token = @token')

    if (result.recordset.length === 0) {
      return NextResponse.json({ valid: false }, { status: 401 })
    }

    return NextResponse.json({ valid: true })
  } catch {
    return NextResponse.json({ valid: false }, { status: 500 })
  } finally {
    await pool?.close()
  }
}
