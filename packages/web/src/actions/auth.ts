'use server';

import sql from 'mssql';
import { signJwt, verifyPassword } from '../lib/auth';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const COOKIE_MAX_AGE = parseInt(process.env.JWT_EXPIRES_IN_SECONDS ?? '28800', 10);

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

export async function login(username: string, password: string): Promise<{ error?: string }> {
  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getWebPool().connect();

    const result = await pool
      .request()
      .input('username', sql.NVarChar, username)
      .query<{ id: number; username: string; password_hash: string; active_token: string | null; role: string }>(
        'SELECT id, username, password_hash, active_token, role FROM users WHERE username = @username'
      );

    const user = result.recordset[0];
    if (!user) return { error: 'Identifiants incorrects' };

    const passwordValid = await verifyPassword(password, user.password_hash);
    if (!passwordValid) return { error: 'Identifiants incorrects' };

    if (user.active_token) {
      return { error: 'SESSION_ACTIVE' };
    }

    const token = await signJwt({ sub: user.id, username: user.username, role: user.role });

    await pool
      .request()
      .input('token', sql.NVarChar, token)
      .input('id', sql.Int, user.id)
      .query('UPDATE users SET active_token = @token WHERE id = @id');

    const cookieStore = await cookies();
    cookieStore.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: COOKIE_MAX_AGE,
    });

    return {};
  } catch (e) {
    console.error('[AUTH] Login error:', e);
    return { error: 'Erreur serveur' };
  } finally {
    await pool?.close();
  }
}

export async function forceLogin(username: string, password: string): Promise<{ error?: string }> {
  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getWebPool().connect();

    const result = await pool
      .request()
      .input('username', sql.NVarChar, username)
      .query<{ id: number; username: string; password_hash: string; role: string }>(
        'SELECT id, username, password_hash, role FROM users WHERE username = @username'
      );

    const user = result.recordset[0];
    if (!user) return { error: 'Identifiants incorrects' };

    const passwordValid = await verifyPassword(password, user.password_hash);
    if (!passwordValid) return { error: 'Identifiants incorrects' };

    const token = await signJwt({ sub: user.id, username: user.username, role: user.role });

    await pool
      .request()
      .input('token', sql.NVarChar, token)
      .input('id', sql.Int, user.id)
      .query('UPDATE users SET active_token = @token WHERE id = @id');

    const cookieStore = await cookies();
    cookieStore.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: COOKIE_MAX_AGE,
    });

    return {};
  } catch (e) {
    console.error('[AUTH] ForceLogin error:', e);
    return { error: 'Erreur serveur' };
  } finally {
    await pool?.close();
  }
}

export async function logout(): Promise<void> {
  let pool: sql.ConnectionPool | null = null;
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;

    if (token) {
      pool = await getWebPool().connect();
      await pool
        .request()
        .input('token', sql.NVarChar, token)
        .query('UPDATE users SET active_token = NULL WHERE active_token = @token');
      cookieStore.delete('auth-token');
    }
  } catch (e) {
    console.error('[AUTH] Logout error:', e);
  } finally {
    await pool?.close();
  }
  redirect('/login');
}
