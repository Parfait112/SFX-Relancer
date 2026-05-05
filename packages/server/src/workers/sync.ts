import 'dotenv/config'
import { runSyncCycle } from '../worker/sync-cycle'

const intervalMinutes = parseInt(process.env.WORKER_INTERVAL_MINUTES ?? '30', 10)
const intervalMs = intervalMinutes * 60 * 1000

async function start(): Promise<void> {
  console.log(`[sync] démarré — cycle toutes les ${intervalMinutes} minutes`)
  await runSyncCycle()
  setInterval(runSyncCycle, intervalMs)
}

start().catch(console.error)
