import type { AgentId } from '@/lib/agents/types'

export type DAGNodeStatus = 'pending' | 'running' | 'completed' | 'failed' | 'paused' | 'skipped'

export type DAGNode = {
  id: AgentId
  dependencies: AgentId[]
  status: DAGNodeStatus
  output?: unknown
  error?: string
  startedAt?: number
  completedAt?: number
  attempt: number
}

export type DAGEdge = {
  from: AgentId
  to: AgentId
}

export type DAGExecutionState = {
  nodes: Map<AgentId, DAGNode>
  edges: DAGEdge[]
  status: 'running' | 'completed' | 'failed' | 'paused'
  pausedAt?: AgentId
  startedAt: number
  completedAt?: number
}

export type DAGExecutionEvent = {
  type: 'node_started' | 'node_completed' | 'node_failed' | 'node_paused' | 'dag_completed' | 'dag_failed' | 'dag_paused'
  nodeId?: AgentId
  timestamp: number
  data?: unknown
}

export type DAGExecutionOptions = {
  maxConcurrency?: number
  onEvent?: (event: DAGExecutionEvent) => void
  pauseBeforeNode?: AgentId
  checkpointState?: Record<string, unknown>
}
