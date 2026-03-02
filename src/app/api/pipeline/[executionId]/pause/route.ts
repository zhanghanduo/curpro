import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { redis } from '@/lib/redis'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ executionId: string }> },
) {
  const { executionId } = await params
  const body = await request.json().catch(() => ({}))
  const { nodeId } = body as { nodeId?: string }

  const execution = await prisma.dAGExecution.findUnique({
    where: { id: executionId },
  })

  if (!execution) {
    return NextResponse.json({ error: 'Execution not found' }, { status: 404 })
  }

  if (execution.status !== 'running' && execution.status !== 'queued') {
    return NextResponse.json(
      { error: `Cannot pause execution in status: ${execution.status}` },
      { status: 400 },
    )
  }

  // Publish pause command via Redis
  await redis.publish(`pipeline:${executionId}:control`, JSON.stringify({
    command: 'pause',
    nodeId: nodeId || null,
  }))

  await prisma.dAGExecution.update({
    where: { id: executionId },
    data: { status: 'paused' },
  })

  return NextResponse.json({ success: true, status: 'paused' })
}
