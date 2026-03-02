import { Worker, type Job } from 'bullmq'
import { queueRedis } from '@/lib/redis'
import { prisma } from '@/lib/prisma'
import { QUEUE_NAME } from '@/lib/task/queues'
import { TASK_TYPE, type TaskJobData } from '@/lib/task/types'
import { createDefaultPipeline } from '@/lib/dag/default-pipeline'
import { executeDAG } from '@/lib/dag/executor'
import { redis } from '@/lib/redis'
import type { AgentId } from '@/lib/agents/types'
import type { DAGExecutionEvent } from '@/lib/dag/types'

async function processPipelineRun(job: Job<TaskJobData>) {
  const { executionId, projectId, scriptContent, locale } = job.data

  // Mark as running
  await prisma.dAGExecution.update({
    where: { id: executionId },
    data: { status: 'running', startedAt: new Date() },
  })

  const pipeline = createDefaultPipeline()

  const publishEvent = async (event: DAGExecutionEvent) => {
    const eventData = JSON.stringify(event)
    // Publish to Redis channel for SSE
    await redis.publish(`pipeline:${executionId}`, eventData)

    // Also save checkpoints on node completion
    if (event.type === 'node_completed' && event.nodeId) {
      await prisma.dAGCheckpoint.create({
        data: {
          executionId,
          nodeKey: event.nodeId,
          version: 1,
          state: JSON.stringify(event.data),
        },
      })
    }

    // Update node states in execution record
    const nodeStates: Record<string, string> = {}
    for (const [id, node] of pipeline.nodes) {
      nodeStates[id] = node.status
    }
    await prisma.dAGExecution.update({
      where: { id: executionId },
      data: { nodeStates: JSON.stringify(nodeStates) },
    })
  }

  try {
    const finalState = await executeDAG(pipeline, locale, { scriptContent }, {
      onEvent: (event) => { void publishEvent(event) },
    })

    // Persist compiled prompts if pipeline completed
    if (finalState.status === 'completed') {
      const compilerNode = finalState.nodes.get('prompt_compiler' as AgentId)
      if (compilerNode?.output) {
        const compiled = compilerNode.output as {
          compiledPanels: Array<{
            panelNumber: number
            sceneNumber: number
            imagePrompt: string
            videoPrompt: string
            negativePrompt: string
          }>
        }

        // Save compiled panels to DB
        for (const panel of compiled.compiledPanels) {
          await prisma.panel.upsert({
            where: {
              id: `${projectId}-panel-${panel.panelNumber}`,
            },
            create: {
              id: `${projectId}-panel-${panel.panelNumber}`,
              projectId,
              panelNumber: panel.panelNumber,
              imagePrompt: panel.imagePrompt,
              videoPrompt: panel.videoPrompt,
              negativePrompt: panel.negativePrompt,
            },
            update: {
              imagePrompt: panel.imagePrompt,
              videoPrompt: panel.videoPrompt,
              negativePrompt: panel.negativePrompt,
            },
          })
        }
      }
    }

    await prisma.dAGExecution.update({
      where: { id: executionId },
      data: {
        status: finalState.status === 'completed' ? 'completed' : 'failed',
        completedAt: new Date(),
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    await prisma.dAGExecution.update({
      where: { id: executionId },
      data: {
        status: 'failed',
        error: message,
        completedAt: new Date(),
      },
    })
    throw error
  }
}

async function processTextTask(job: Job<TaskJobData>) {
  switch (job.data.type) {
    case TASK_TYPE.PIPELINE_RUN:
      return await processPipelineRun(job)
    default:
      throw new Error(`Unknown task type: ${job.data.type}`)
  }
}

export function createTextWorker() {
  return new Worker<TaskJobData>(
    QUEUE_NAME.TEXT,
    async (job) => await processTextTask(job),
    {
      connection: queueRedis as never,
      concurrency: Number.parseInt(process.env.QUEUE_CONCURRENCY_TEXT || '10', 10) || 10,
    },
  )
}
