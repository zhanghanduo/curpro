import { prisma } from '@/lib/prisma'
import Redis from 'ioredis'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ executionId: string }> },
) {
  const { executionId } = await params

  // Verify execution exists
  const execution = await prisma.dAGExecution.findUnique({
    where: { id: executionId },
    include: { checkpoints: true },
  })

  if (!execution) {
    return new Response(JSON.stringify({ error: 'Execution not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // Set up SSE stream
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      // Send initial state
      const initialData = {
        type: 'init',
        execution: {
          id: execution.id,
          status: execution.status,
          nodeStates: execution.nodeStates ? JSON.parse(execution.nodeStates) : {},
          checkpoints: execution.checkpoints.map((cp) => ({
            nodeKey: cp.nodeKey,
            version: cp.version,
          })),
        },
        timestamp: Date.now(),
      }
      controller.enqueue(encoder.encode(`data: ${JSON.stringify(initialData)}\n\n`))

      // If already completed/failed, close the stream
      if (execution.status === 'completed' || execution.status === 'failed') {
        controller.close()
        return
      }

      // Subscribe to Redis channel for live updates
      const REDIS_HOST = process.env.REDIS_HOST || '127.0.0.1'
      const REDIS_PORT = Number.parseInt(process.env.REDIS_PORT || '6379', 10)
      const subscriber = new Redis({
        host: REDIS_HOST,
        port: REDIS_PORT,
        username: process.env.REDIS_USERNAME,
        password: process.env.REDIS_PASSWORD,
        maxRetriesPerRequest: null,
      })

      const channel = `pipeline:${executionId}`

      subscriber.subscribe(channel, (err) => {
        if (err) {
          console.error('[SSE] Subscribe error:', err)
          controller.close()
        }
      })

      subscriber.on('message', (_ch, message) => {
        try {
          controller.enqueue(encoder.encode(`data: ${message}\n\n`))

          const event = JSON.parse(message)
          if (event.type === 'dag_completed' || event.type === 'dag_failed') {
            subscriber.unsubscribe(channel)
            subscriber.quit()
            controller.close()
          }
        } catch {
          // Ignore parse errors
        }
      })

      // Cleanup on abort
      _request.signal?.addEventListener('abort', () => {
        subscriber.unsubscribe(channel)
        subscriber.quit()
        controller.close()
      })
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
