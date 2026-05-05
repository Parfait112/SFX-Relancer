import 'dotenv/config'
import { runRelanceNumero } from '../worker/relance-cycle'

const intervalMinutes = parseInt(process.env.WORKER_INTERVAL_MINUTES ?? '30', 10)
const intervalMs = intervalMinutes * 60 * 1000

async function start(): Promise<void> {
  console.log(`[relance-1] démarré — cycle toutes les ${intervalMinutes} minutes`)
  await runRelanceNumero(1)
  setInterval(() => runRelanceNumero(1), intervalMs)
}

start().catch(console.error)
