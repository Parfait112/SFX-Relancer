import 'dotenv/config'
import { runCycle } from './worker/cycle'

const intervalMinutes = parseInt(process.env.WORKER_INTERVAL_MINUTES ?? '30', 10)
const intervalMs = intervalMinutes * 60 * 1000

async function start(): Promise<void> {
  console.log(`Worker démarré — cycle toutes les ${intervalMinutes} minutes`)
  await runCycle()
  setInterval(runCycle, intervalMs)
}

start().catch(console.error)
