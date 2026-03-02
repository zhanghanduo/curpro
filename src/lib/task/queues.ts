import { Queue, type JobsOptions } from 'bullmq'
import { queueRedis } from '@/lib/redis'
import type { TaskJobData } from './types'

export const QUEUE_NAME = {
  TEXT: 'cutpro-text',
  IMAGE: 'cutpro-image',
  VIDEO: 'cutpro-video',
  VOICE: 'cutpro-voice',
} as const

const defaultJobOptions: JobsOptions = {
  removeOnComplete: 200,
  removeOnFail: 200,
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 2_000,
  },
}

export const textQueue = new Queue<TaskJobData>(QUEUE_NAME.TEXT, {
  connection: queueRedis as never,
  defaultJobOptions,
})
