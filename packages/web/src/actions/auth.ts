'use server';

import sql from 'mssql';
import { signJwt, verifyPassword } from '../lib/auth';
import { cookies } from 'next/headers';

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
    console.log('[AUTH] Tentative login pour:', username);
    pool = await getWebPool().connect();
    console.log('[AUTH] Pool connecté');
    
    const result = await pool
      .request()
      .input('username', sql.NVarChar, username)
      .query<{ id: number; username: string; password_hash: string }>(
        'SELECT id, username, password_hash FROM users WHERE username = @username'
      );

    console.log('[AUTH] User trouvé:', result.recordset.length > 0);
    const user = result.recordset[0];
    
    if (!user) {
      console.log('[AUTH] User non trouvé');
      return { error: 'Identifiants incorrects' };
    }

    const passwordValid = await verifyPassword(password, user.password_hash);
    console.log('[AUTH] Password valide:', passwordValid);
    
    if (!passwordValid) {
      return { error: 'Identifiants incorrects' };
    }

    const token = await signJwt({ sub: user.id, username: user.username });
    console.log('[AUTH] Token généré, longueur:', token.length);
    
    const cookieStore = await cookies();
    cookieStore.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: COOKIE_MAX_AGE,
    });
    console.log('[AUTH] Cookie posé');

    return {};
  } catch (e) {
    console.error('[AUTH] Login error:', e);
    return { error: 'Erreur serveur' };
  } finally {
    await pool?.close();
  }
}

export async function logout(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete('auth-token');
}
