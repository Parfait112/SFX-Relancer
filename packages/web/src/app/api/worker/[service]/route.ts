import { NextResponse } from 'next/server'
import { spawn } from 'child_process'
import path from 'path'
import sql from 'mssql'

const SERVICE_SCRIPTS: Record<string, string> = {
  sync: 'src/workers/sync.ts',
  'relance-1': 'src/workers/relance-1.ts',
  'relance-2': 'src/workers/relance-2.ts',
  'relance-3': 'src/workers/relance-3.ts',
}

const runningProcesses: Record<string, ReturnType<typeof spawn>> = {}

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

async function updateWorkerStatus(service: string, statut: string, pid: number | null): Promise<void> {
  let pool: sql.ConnectionPool | null = null
  try {
    pool = await getWebPool().connect()
    await pool.request()
      .input('statut', sql.NVarChar, statut)
      .input('pid', sql.Int, pid)
      .input('service', sql.NVarChar, service)
      .query('UPDATE worker_configs SET statut=@statut, pid=@pid, updated_at=GETDATE() WHERE service=@service')
  } finally {
    await pool?.close()
  }
}

export async function POST(
  request: Request,
  { params }: { params: { service: string } }
): Promise<NextResponse> {
  const { service } = params
  const { action } = await request.json() as { action: 'start' | 'stop' }

  if (!SERVICE_SCRIPTS[service]) {
    return NextResponse.json({ error: 'Service inconnu' }, { status: 400 })
  }

  if (action === 'stop') {
    const proc = runningProcesses[service]
    if (proc) {
      proc.kill('SIGTERM')
      delete runningProcesses[service]
    }
    await updateWorkerStatus(service, 'stopped', null)
    return NextResponse.json({ statut: 'stopped' })
  }

  if (action === 'start') {
    if (runningProcesses[service]) {
      return NextResponse.json({ statut: 'running' })
    }

    const serverPath = path.resolve(process.cwd(), '..', 'server')
    const scriptPath = SERVICE_SCRIPTS[service]

    const proc = spawn('npx', ['ts-node', scriptPath], {
      cwd: serverPath,
      detached: false,
      stdio: 'pipe',
      shell: true,
      env: { ...process.env },
    })

    runningProcesses[service] = proc

    proc.on('exit', async () => {
      delete runningProcesses[service]
      await updateWorkerStatus(service, 'stopped', null)
    })

    await updateWorkerStatus(service, 'running', proc.pid ?? null)
    return NextResponse.json({ statut: 'running', pid: proc.pid })
  }

  return NextResponse.json({ error: 'Action invalide' }, { status: 400 })
}
