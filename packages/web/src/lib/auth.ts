import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';

const getSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not defined');
  return new TextEncoder().encode(secret);
};

export async function signJwt(payload: Record<string, unknown>): Promise<string> {
  const expiresIn = process.env.JWT_EXPIRES_IN ?? '8h';
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getSecret());
}

export async function verifyJwt(token: string): Promise<Record<string, unknown> | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function hashPassword(pwd: string): Promise<string> {
  return bcrypt.hash(pwd, 10);
}

export async function verifyPassword(pwd: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pwd, hash);
}

export async function getSessionRole(): Promise<string | null> {
  const { cookies } = await import('next/headers')
  const cookieStore = await cookies()
  const token = cookieStore.get('auth-token')?.value
  if (!token) return null
  const payload = await verifyJwt(token)
  return (payload?.role as string) ?? null
}

export async function getSessionUser(): Promise<{ username: string; role: string } | null> {
  const { cookies } = await import('next/headers')
  const cookieStore = await cookies()
  const token = cookieStore.get('auth-token')?.value
  if (!token) return null
  const payload = await verifyJwt(token)
  if (!payload) return null
  return {
    username: (payload.username as string) ?? '',
    role: (payload.role as string) ?? 'system',
  }
}
