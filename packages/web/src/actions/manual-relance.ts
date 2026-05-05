'use server';

import nodemailer from 'nodemailer';
import sql from 'mssql';

function getWebPool() {
  return new sql.ConnectionPool({
    server: process.env.DB_WEB_SERVER!,
    port: parseInt(process.env.DB_WEB_PORT ?? '1433', 10),
    database: process.env.DB_WEB_DATABASE!,
    user: process.env.DB_WEB_USER!,
    password: process.env.DB_WEB_PASSWORD!,
    options: { encrypt: false, trustServerCertificate: true },
  });
}

function getWorkerPool() {
  return new sql.ConnectionPool({
    server: process.env.DB_WORKER_SERVER!,
    port: parseInt(process.env.DB_WORKER_PORT ?? '1433', 10),
    database: process.env.DB_WORKER_DATABASE!,
    user: process.env.DB_WORKER_USER!,
    password: process.env.DB_WORKER_PASSWORD!,
    options: { encrypt: false, trustServerCertificate: true },
  });
}

export type QuotationDetail = {
  id: number;
  cotation_id: string;
  code_client: string;
  email_client: string;
  type_transport: string;
  date_transmission: Date;
  statut: string;
  compteur_relances: number;
  date_derniere_relance: Date | null;
  libele_cotation: string;
};

export type AuditLogDetail = {
  id: number;
  date_envoi: Date;
  numero_relance: number;
  statut: string;
  message_erreur: string | null;
};

export async function getQuotationDetail(cotation_id: string): Promise<QuotationDetail | null> {
  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getWorkerPool().connect();
    const result = await pool.request()
      .input('cotation_id', sql.NVarChar, cotation_id)
      .query<QuotationDetail>(
        'SELECT id, cotation_id, code_client, email_client, type_transport, date_transmission, statut, compteur_relances, date_derniere_relance, libele_cotation FROM quotations WHERE cotation_id = @cotation_id'
      );
    return result.recordset[0] ?? null;
  } finally {
    await pool?.close();
  }
}

export async function getQuotationAuditLogs(cotation_id: string): Promise<AuditLogDetail[]> {
  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getWebPool().connect();
    const result = await pool.request()
      .input('cotation_id', sql.NVarChar, cotation_id)
      .query<AuditLogDetail>(
        'SELECT id, date_envoi, numero_relance, statut, message_erreur FROM audit_logs WHERE cotation_id = @cotation_id ORDER BY date_envoi DESC'
      );
    return result.recordset;
  } finally {
    await pool?.close();
  }
}

export async function sendManualRelance(
  cotation_id: string,
  sujet: string,
  corps_html: string
): Promise<{ error?: string }> {
  let webPool: sql.ConnectionPool | null = null;
  let workerPool: sql.ConnectionPool | null = null;

  try {
    webPool = await getWebPool().connect();
    workerPool = await getWorkerPool().connect();

    const quotationResult = await workerPool.request()
      .input('cotation_id', sql.NVarChar, cotation_id)
      .query<QuotationDetail>(
        'SELECT cotation_id, email_client, type_transport, compteur_relances FROM quotations WHERE cotation_id = @cotation_id'
      );

    const quotation = quotationResult.recordset[0];
    if (!quotation) return { error: 'Cotation introuvable' };

    const smtpResult = await webPool.request()
      .query<{ email_expediteur: string; password: string; host: string; port: number }>(
        'SELECT TOP 1 email_expediteur, password, host, port FROM smtp_configs'
      );

    const smtp = smtpResult.recordset[0];
    if (!smtp) return { error: 'Configuration SMTP introuvable — allez dans Paramètres pour configurer le compte email' };

  

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: { user: smtp.email_expediteur, pass: smtp.password },
      tls: { rejectUnauthorized: false },
    });

    try {
      await transporter.verify();
      console.log('[SMTP] connexion vérifiée');
    } catch (verifyErr) {
      const msg = (verifyErr as Error).message;
      console.error('[SMTP] échec vérification:', msg);
      return { error: `Erreur SMTP : ${msg}` };
    }

    await transporter.sendMail({
      from: smtp.email_expediteur,
      to: quotation.email_client,
      subject: sujet,
      html: corps_html,
    });
    console.log('[SMTP] email envoyé avec succès');

    const numero_relance = quotation.compteur_relances + 1;

    await workerPool.request()
      .input('cotation_id', sql.NVarChar, cotation_id)
      .input('compteur', sql.Int, numero_relance)
      .query('UPDATE quotations SET compteur_relances = @compteur, date_derniere_relance = GETDATE() WHERE cotation_id = @cotation_id');

    await webPool.request()
      .input('cotation_id', sql.NVarChar, cotation_id)
      .input('client_email', sql.NVarChar, quotation.email_client)
      .input('type_transport', sql.NVarChar, quotation.type_transport)
      .input('numero_relance', sql.Int, numero_relance)
      .query(
        `INSERT INTO audit_logs (cotation_id, client_email, date_envoi, type_transport, numero_relance, statut)
         VALUES (@cotation_id, @client_email, GETDATE(), @type_transport, @numero_relance, 'success')`
      );

    return {};
  } catch (e) {
    return { error: (e as Error).message };
  } finally {
    await webPool?.close();
    await workerPool?.close();
  }
}

export async function getTemplateForRelance(
  type_transport: string,
  numero_relance: number
): Promise<{ sujet: string; corps_html: string } | null> {
  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getWebPool().connect();

    // Essai exact
    const exact = await pool.request()
      .input('type_transport', sql.NVarChar, type_transport)
      .input('numero_relance', sql.Int, numero_relance)
      .query<{ sujet: string; corps_html: string }>(
        'SELECT sujet, corps_html FROM email_templates WHERE type_transport = @type_transport AND numero_relance = @numero_relance'
      );
    if (exact.recordset[0]) return exact.recordset[0];

    // Fallback : même numéro de relance, n'importe quel transport
    const fallback = await pool.request()
      .input('numero_relance', sql.Int, numero_relance)
      .query<{ sujet: string; corps_html: string }>(
        'SELECT TOP 1 sujet, corps_html FROM email_templates WHERE numero_relance = @numero_relance'
      );
    return fallback.recordset[0] ?? null;
  } finally {
    await pool?.close();
  }
}

export async function getAllTemplates(): Promise<{ type_transport: string; numero_relance: number; sujet: string; corps_html: string }[]> {
  let pool: sql.ConnectionPool | null = null;
  try {
    pool = await getWebPool().connect();
    const result = await pool.request()
      .query<{ type_transport: string; numero_relance: number; sujet: string; corps_html: string }>(
        'SELECT type_transport, numero_relance, sujet, corps_html FROM email_templates ORDER BY type_transport, numero_relance'
      );
    return result.recordset;
  } finally {
    await pool?.close();
  }
}
