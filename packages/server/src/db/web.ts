import sql from 'mssql'

function parseConnectionUrl(url: string): sql.config {
  const withoutScheme = url.replace(/^sqlserver:\/\//, '')
  const [hostPart, ...paramParts] = withoutScheme.split(';')
  const [server, portStr] = hostPart.split(':')

  const params: Record<string, string> = {}
  for (const part of paramParts) {
    const eq = part.indexOf('=')
    if (eq !== -1) {
      params[part.slice(0, eq).toLowerCase()] = part.slice(eq + 1)
    }
  }

  return {
    server,
    port: portStr ? parseInt(portStr, 10) : 1433,
    database: params['database'],
    user: params['user'],
    password: params['password'],
    options: {
      encrypt: false,
      trustServerCertificate: params['trustservercertificate'] === 'true',
    },
  }
}

const pool = new sql.ConnectionPool(parseConnectionUrl(process.env.DATABASE_URL_WEB!))

let poolConnected = false

async function getPool(): Promise<sql.ConnectionPool> {
  if (!poolConnected) {
    await pool.connect()
    poolConnected = true
  }
  return pool
}

export type SmtpConfigRow = {
  email_expediteur: string
  password: string
  host: string
  port: number
}

export type RelayConfigRow = {
  type_transport: string
  numero_relance: number
  langue: string
  delai_heures: number
  langue_active: string
}

export type EmailTemplateRow = {
  type_transport: string
  numero_relance: number
  langue: string
  sujet: string
  corps_html: string
}

export type AuditLogData = {
  cotation_id: string
  client_email: string
  type_transport: string
  numero_relance: number
  statut: string
  message_erreur?: string
}

export async function getSmtpConfig(): Promise<SmtpConfigRow | null> {
  const p = await getPool()
  const result = await p
    .request()
    .query<SmtpConfigRow>('SELECT TOP 1 email_expediteur, password, host, port FROM smtp_configs')
  return result.recordset[0] ?? null
}

export async function getRelayConfigs(): Promise<RelayConfigRow[]> {
  const p = await getPool()
  const result = await p
    .request()
    .query<RelayConfigRow>('SELECT type_transport, numero_relance, langue, delai_heures, langue_active FROM relay_configs')
  return result.recordset
}

export async function getEmailTemplate(
  type_transport: string,
  numero_relance: number,
  langue: string
): Promise<EmailTemplateRow | null> {
  const p = await getPool()
  const result = await p
    .request()
    .input('type_transport', sql.NVarChar, type_transport)
    .input('numero_relance', sql.Int, numero_relance)
    .input('langue', sql.NVarChar, langue)
    .query<EmailTemplateRow>(
      'SELECT type_transport, numero_relance, langue, sujet, corps_html FROM email_templates WHERE type_transport = @type_transport AND numero_relance = @numero_relance AND langue = @langue'
    )
  return result.recordset[0] ?? null
}

export async function createAuditLog(data: AuditLogData): Promise<void> {
  const p = await getPool()
  await p
    .request()
    .input('cotation_id', sql.NVarChar, data.cotation_id)
    .input('client_email', sql.NVarChar, data.client_email)
    .input('type_transport', sql.NVarChar, data.type_transport)
    .input('numero_relance', sql.Int, data.numero_relance)
    .input('statut', sql.NVarChar, data.statut)
    .input('message_erreur', sql.NVarChar, data.message_erreur ?? null)
    .query(
      `INSERT INTO audit_logs (cotation_id, client_email, date_envoi, type_transport, numero_relance, statut, message_erreur)
       VALUES (@cotation_id, @client_email, GETDATE(), @type_transport, @numero_relance, @statut, @message_erreur)`
    )
}

export async function closeWebDb(): Promise<void> {
  if (poolConnected) {
    await pool.close()
    poolConnected = false
  }
}
