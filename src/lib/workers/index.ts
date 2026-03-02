import { createTextWorker } from './text.worker'

console.log('[Workers] Starting CutPro workers...')

const workers = [
  createTextWorker(),
]

console.log(`[Workers] ${workers.length} worker(s) started`)

async function shutdown(signal: string) {
  console.log(`[Workers] Received ${signal}, shutting down...`)
  await Promise.all(workers.map(async (worker) => await worker.close()))
  console.log('[Workers] All workers closed')
  process.exit(0)
}

process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('SIGTERM', () => void shutdown('SIGTERM'))
