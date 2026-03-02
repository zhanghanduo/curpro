import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { redis } from '@/lib/redis'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ executionId: string }> },
) {
  const { executionId } = await params

  const execution = await prisma.dAGExecution.findUnique({
    where: { id: executionId },
  })

  if (!execution) {
    return NextResponse.json({ error: 'Execution not found' }, { status: 404 })
  }

  if (execution.status !== 'paused') {
    return NextResponse.json(
      { error: `Cannot resume execution in status: ${execution.status}` },
      { status: 400 },
    )
  }

  // Publish resume command via Redis
  await redis.publish(`pipeline:${executionId}:control`, JSON.stringify({
    command: 'resume',
  }))

  await prisma.dAGExecution.update({
    where: { id: executionId },
    data: { status: 'running' },
  })

  return NextResponse.json({ success: true, status: 'running' })
}
