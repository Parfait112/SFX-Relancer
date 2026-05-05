import 'dotenv/config'
import { runRelanceCycle } from '../worker/relance-cycle'

const intervalMinutes = parseInt(process.env.WORKER_INTERVAL_MINUTES ?? '30', 10)
const intervalMs = intervalMinutes * 60 * 1000

async function start(): Promise<void> {
  console.log(`[route] démarré — cycle toutes les ${intervalMinutes} minutes`)
  await runRelanceCycle('Route')
  setInterval(() => runRelanceCycle('Route'), intervalMs)
}

start().catch(console.error)
