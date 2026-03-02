export const TASK_TYPE = {
  PIPELINE_RUN: 'pipeline_run',
} as const

export type TaskType = (typeof TASK_TYPE)[keyof typeof TASK_TYPE]

export const TASK_STATUS = {
  QUEUED: 'queued',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
} as const

export type TaskStatus = (typeof TASK_STATUS)[keyof typeof TASK_STATUS]

export type TaskJobData = {
  executionId: string
  type: TaskType
  projectId: string
  scriptContent: string
  locale: 'zh' | 'en'
}
