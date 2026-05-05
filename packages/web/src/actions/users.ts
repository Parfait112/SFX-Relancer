'use server'

import sql from 'mssql'
import bcrypt from 'bcryptjs'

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

export type UserRow = {
  id: number
  username: string
  role: string
  created_at: string
  is_active: boolean
}

export async function getUsers(): Promise<UserRow[]> {
  let pool: sql.ConnectionPool | null = null
  try {
    pool = await getWebPool().connect()
    const result = await pool.request().query<UserRow>(
      "SELECT id, username, role, created_at, CASE WHEN active_token IS NULL THEN 0 ELSE 1 END as is_active FROM users WHERE role = 'system' ORDER BY created_at DESC"
    )
    return result.recordset
  } finally {
    await pool?.close()
  }
}

export async function createUser(username: string, password: string): Promise<{ error?: string }> {
  if (!username.trim() || !password.trim()) return { error: 'Champs requis' }
  let pool: sql.ConnectionPool | null = null
  try {
    pool = await getWebPool().connect()
    const existing = await pool.request()
      .input('username', sql.NVarChar, username)
      .query('SELECT id FROM users WHERE username = @username')
    if (existing.recordset.length > 0) return { error: "Nom d'utilisateur déjà utilisé" }

    const hash = await bcrypt.hash(password, 10)
    await pool.request()
      .input('username', sql.NVarChar, username)
      .input('hash', sql.NVarChar, hash)
      .query("INSERT INTO users (username, password_hash, role, created_at) VALUES (@username, @hash, 'system', GETDATE())")
    return {}
  } finally {
    await pool?.close()
  }
}

export async function updateUser(id: number, username: string, password?: string): Promise<{ error?: string }> {
  if (!username.trim()) return { error: 'Nom requis' }
  let pool: sql.ConnectionPool | null = null
  try {
    pool = await getWebPool().connect()
    const existing = await pool.request()
      .input('username', sql.NVarChar, username)
      .input('id', sql.Int, id)
      .query('SELECT id FROM users WHERE username = @username AND id != @id')
    if (existing.recordset.length > 0) return { error: "Nom d'utilisateur déjà utilisé" }

    if (password?.trim()) {
      const hash = await bcrypt.hash(password, 10)
      await pool.request()
        .input('username', sql.NVarChar, username)
        .input('hash', sql.NVarChar, hash)
        .input('id', sql.Int, id)
        .query('UPDATE users SET username = @username, password_hash = @hash WHERE id = @id')
    } else {
      await pool.request()
        .input('username', sql.NVarChar, username)
        .input('id', sql.Int, id)
        .query('UPDATE users SET username = @username WHERE id = @id')
    }
    return {}
  } finally {
    await pool?.close()
  }
}

export async function deleteUser(id: number): Promise<void> {
  let pool: sql.ConnectionPool | null = null
  try {
    pool = await getWebPool().connect()
    await pool.request()
      .input('id', sql.Int, id)
      .query("DELETE FROM users WHERE id = @id AND role = 'system'")
  } finally {
    await pool?.close()
  }
}

export async function forceLogoutUser(id: number): Promise<void> {
  let pool: sql.ConnectionPool | null = null
  try {
    pool = await getWebPool().connect()
    await pool.request()
      .input('id', sql.Int, id)
      .query('UPDATE users SET active_token = NULL WHERE id = @id')
  } finally {
    await pool?.close()
  }
}
