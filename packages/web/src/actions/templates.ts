'use server';

import sql from 'mssql';
import { emailTemplateSchema, type EmailTemplateInput } from '../lib/validations';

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

export type EmailTemplateRow = {
  id: number;
  type_transport: string;
  numero_relance: number;
  langue: string;
  sujet: string;
  corps_html: string;
};

export async function getTemplates(): Promise<EmailTemplateRow[]> {
  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getWebPool().connect();
    const result = await pool.request().query<EmailTemplateRow>(
      'SELECT id, type_transport, numero_relance, langue, sujet, corps_html FROM email_templates'
    );
    return result.recordset;
  } finally {
    await pool?.close();
  }
}

export async function upsertTemplate(data: EmailTemplateInput): Promise<{ error?: string }> {
  const parsed = emailTemplateSchema.safeParse(data);
  if (!parsed.success) return { error: 'Le contenu du template ne peut pas être vide' };

  const { type_transport, numero_relance, sujet, corps_html } = parsed.data;
  const langue = (data as EmailTemplateInput & { langue?: string }).langue ?? 'fr';

  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getWebPool().connect();
    const existing = await pool.request()
      .input('type_transport', sql.NVarChar, type_transport)
      .input('numero_relance', sql.Int, numero_relance)
      .input('langue', sql.NVarChar, langue)
      .query('SELECT id FROM email_templates WHERE type_transport=@type_transport AND numero_relance=@numero_relance AND langue=@langue');

    if (existing.recordset.length > 0) {
      await pool.request()
        .input('sujet', sql.NVarChar, sujet)
        .input('corps_html', sql.NVarChar(sql.MAX), corps_html)
        .input('type_transport', sql.NVarChar, type_transport)
        .input('numero_relance', sql.Int, numero_relance)
        .input('langue', sql.NVarChar, langue)
        .query('UPDATE email_templates SET sujet=@sujet, corps_html=@corps_html, updated_at=GETDATE() WHERE type_transport=@type_transport AND numero_relance=@numero_relance AND langue=@langue');
    } else {
      await pool.request()
        .input('type_transport', sql.NVarChar, type_transport)
        .input('numero_relance', sql.Int, numero_relance)
        .input('langue', sql.NVarChar, langue)
        .input('sujet', sql.NVarChar, sujet)
        .input('corps_html', sql.NVarChar(sql.MAX), corps_html)
        .query('INSERT INTO email_templates (type_transport, numero_relance, langue, sujet, corps_html, created_at, updated_at) VALUES (@type_transport, @numero_relance, @langue, @sujet, @corps_html, GETDATE(), GETDATE())');
    }
    return {};
  } finally {
    await pool?.close();
  }
}

export async function deleteTemplate(id: number): Promise<void> {
  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getWebPool().connect();
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM email_templates WHERE id=@id');
  } finally {
    await pool?.close();
  }
}
