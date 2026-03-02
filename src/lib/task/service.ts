import { prisma } from '@/lib/prisma'
import { textQueue } from './queues'
import { TASK_TYPE, type TaskJobData } from './types'

export async function createPipelineTask(input: {
  projectId: string
  scriptContent: string
  locale: 'zh' | 'en'
}): Promise<{ executionId: string }> {
  // Create DAG execution record
  const execution = await prisma.dAGExecution.create({
    data: {
      projectId: input.projectId,
      status: 'queued',
    },
  })

  const jobData: TaskJobData = {
    executionId: execution.id,
    type: TASK_TYPE.PIPELINE_RUN,
    projectId: input.projectId,
    scriptContent: input.scriptContent,
    locale: input.locale,
  }

  await textQueue.add('pipeline_run', jobData, {
    jobId: execution.id,
  })

  return { executionId: execution.id }
}

export async function cancelPipelineTask(executionId: string): Promise<void> {
  await prisma.dAGExecution.update({
    where: { id: executionId },
    data: { status: 'failed', error: 'Cancelled by user' },
  })
}

export async function getExecutionStatus(executionId: string) {
  return prisma.dAGExecution.findUnique({
    where: { id: executionId },
    include: { checkpoints: true },
  })
}
