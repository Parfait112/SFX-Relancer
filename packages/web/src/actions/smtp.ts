'use server';

import nodemailer from 'nodemailer';
import sql from 'mssql';
import { smtpConfigSchema, type SmtpConfigInput } from '../lib/validations';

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

export type SmtpConfigRow = {
  id: number;
  email_expediteur: string;
  password: string;
  host: string;
  port: number;
};

export async function getSmtpConfig(): Promise<SmtpConfigRow | null> {
  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getWebPool().connect();
    const result = await pool.request().query<SmtpConfigRow>(
      'SELECT TOP 1 id, email_expediteur, password, host, port FROM smtp_configs'
    );
    return result.recordset[0] ?? null;
  } finally {
    await pool?.close();
  }
}

export async function updateSmtpConfig(data: SmtpConfigInput): Promise<{ error?: string }> {
  const result = smtpConfigSchema.safeParse(data);
  if (!result.success) return { error: 'Configuration SMTP invalide' };

  const { email_expediteur, password, host, port } = result.data;

  const transport = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: { user: email_expediteur, pass: password },
    tls: { rejectUnauthorized: false },
  });

  try {
    await transport.verify();
  } catch (error) {
    return { error: (error as Error).message };
  }

  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getWebPool().connect();
    const existing = await pool.request().query('SELECT TOP 1 id FROM smtp_configs');
    if (existing.recordset.length > 0) {
      await pool.request()
        .input('email_expediteur', sql.NVarChar, email_expediteur)
        .input('password', sql.NVarChar, password)
        .input('host', sql.NVarChar, host)
        .input('port', sql.Int, port)
        .query('UPDATE smtp_configs SET email_expediteur=@email_expediteur, password=@password, host=@host, port=@port WHERE id=1');
    } else {
      await pool.request()
        .input('email_expediteur', sql.NVarChar, email_expediteur)
        .input('password', sql.NVarChar, password)
        .input('host', sql.NVarChar, host)
        .input('port', sql.Int, port)
        .query('INSERT INTO smtp_configs (email_expediteur, password, host, port, updated_at) VALUES (@email_expediteur, @password, @host, @port, GETDATE())');
    }
    return {};
  } finally {
    await pool?.close();
  }
}

export async function sendTestEmail(to: string): Promise<{ error?: string }> {
  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getWebPool().connect();
    const result = await pool.request().query<{ email_expediteur: string; password: string }>(
      'SELECT TOP 1 email_expediteur, password FROM smtp_configs'
    );
    const config = result.recordset[0];
    if (!config) return { error: 'Aucune configuration SMTP enregistrée' };

    const transport = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: { user: config.email_expediteur, pass: config.password },
      tls: { rejectUnauthorized: false },
    });

    await transport.sendMail({
      from: config.email_expediteur,
      to,
      subject: 'Test SMTP — Relance Client',
      html: '<p>Ceci est un email de test envoyé depuis l\'application <strong>Relance Client</strong>.</p>',
    });

    return {};
  } catch (e) {
    return { error: (e as Error).message };
  } finally {
    await pool?.close();
  }
}
