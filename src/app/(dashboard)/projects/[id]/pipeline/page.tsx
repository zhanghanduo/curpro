'use client'

import { useEffect, useState, useRef } from 'react'
import { useParams, useSearchParams } from 'next/navigation'

type NodeState = {
  id: string
  name: string
  emoji: string
  status: 'pending' | 'running' | 'completed' | 'failed' | 'paused' | 'skipped'
  output?: unknown
  layer: number
}

const PIPELINE_NODES: { id: string; name: string; emoji: string; layer: number }[] = [
  { id: 'script_analyst', name: 'Script Analyst', emoji: '📝', layer: 0 },
  { id: 'casting_director', name: 'Casting Director', emoji: '🎭', layer: 1 },
  { id: 'scenic_designer', name: 'Scenic Designer', emoji: '🏞️', layer: 1 },
  { id: 'clip_master', name: 'Clip Master', emoji: '✂️', layer: 1 },
  { id: 'storyboard_artist', name: 'Storyboard Artist', emoji: '🎨', layer: 2 },
  { id: 'cinematographer', name: 'Cinematographer', emoji: '🎥', layer: 3 },
  { id: 'acting_director', name: 'Acting Director', emoji: '🎬', layer: 3 },
  { id: 'art_director', name: 'Art Director', emoji: '🖌️', layer: 3 },
  { id: 'prompt_compiler', name: 'Prompt Compiler', emoji: '⚙️', layer: 4 },
]

const STATUS_COLORS: Record<string, string> = {
  pending: 'border-gray-700 bg-gray-900',
  running: 'border-blue-500 bg-blue-950 animate-pulse',
  completed: 'border-green-600 bg-green-950',
  failed: 'border-red-600 bg-red-950',
  paused: 'border-yellow-600 bg-yellow-950',
  skipped: 'border-gray-800 bg-gray-950 opacity-50',
}

const STATUS_BADGES: Record<string, string> = {
  pending: 'text-gray-500',
  running: 'text-blue-400',
  completed: 'text-green-400',
  failed: 'text-red-400',
  paused: 'text-yellow-400',
  skipped: 'text-gray-600',
}

export default function PipelinePage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const projectId = params.id as string
  const executionId = searchParams.get('executionId')

  const [nodes, setNodes] = useState<NodeState[]>(
    PIPELINE_NODES.map((n) => ({ ...n, status: 'pending' })),
  )
  const [dagStatus, setDagStatus] = useState<string>('connecting')
  const [expandedNode, setExpandedNode] = useState<string | null>(null)
  const eventSourceRef = useRef<EventSource | null>(null)

  useEffect(() => {
    if (!executionId) return

    const es = new EventSource(`/api/pipeline/${executionId}/status`)
    eventSourceRef.current = es

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)

        if (data.type === 'init') {
          setDagStatus(data.execution.status)
          const nodeStates = data.execution.nodeStates || {}
          setNodes((prev) =>
            prev.map((n) => ({
              ...n,
              status: nodeStates[n.id] || 'pending',
            })),
          )
          return
        }

        if (data.type === 'node_started' && data.nodeId) {
          setNodes((prev) =>
            prev.map((n) => (n.id === data.nodeId ? { ...n, status: 'running' } : n)),
          )
        }

        if (data.type === 'node_completed' && data.nodeId) {
          setNodes((prev) =>
            prev.map((n) =>
              n.id === data.nodeId
                ? { ...n, status: 'completed', output: data.data?.output }
                : n,
            ),
          )
        }

        if (data.type === 'node_failed' && data.nodeId) {
          setNodes((prev) =>
            prev.map((n) => (n.id === data.nodeId ? { ...n, status: 'failed' } : n)),
          )
        }

        if (data.type === 'dag_completed') {
          setDagStatus('completed')
          es.close()
        }

        if (data.type === 'dag_failed') {
          setDagStatus('failed')
          es.close()
        }

        if (data.type === 'dag_paused') {
          setDagStatus('paused')
        }
      } catch {
        // Ignore parse errors
      }
    }

    es.onerror = () => {
      setDagStatus('disconnected')
    }

    return () => {
      es.close()
    }
  }, [executionId])

  async function handlePause() {
    if (!executionId) return
    await fetch(`/api/pipeline/${executionId}/pause`, { method: 'POST' })
  }

  async function handleResume() {
    if (!executionId) return
    await fetch(`/api/pipeline/${executionId}/resume`, { method: 'POST' })
  }

  // Group nodes by layer
  const layers = [0, 1, 2, 3, 4].map((layer) => nodes.filter((n) => n.layer === layer))

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <a
            href={`/projects/${projectId}/script`}
            className="text-sm text-gray-500 hover:text-gray-300"
          >
            &larr; Script
          </a>
          <h1 className="mt-1 text-2xl font-bold">Pipeline</h1>
          <p className="text-sm text-gray-500">
            Status: <span className={STATUS_BADGES[dagStatus] || 'text-gray-400'}>{dagStatus}</span>
          </p>
        </div>
        <div className="flex gap-2">
          {dagStatus === 'running' && (
            <button
              onClick={handlePause}
              className="rounded-lg bg-yellow-600 px-4 py-2 text-sm font-medium hover:bg-yellow-500"
            >
              Pause
            </button>
          )}
          {dagStatus === 'paused' && (
            <button
              onClick={handleResume}
              className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium hover:bg-green-500"
            >
              Resume
            </button>
          )}
        </div>
      </div>

      {/* DAG Visualization */}
      <div className="space-y-6">
        {layers.map((layerNodes, layerIndex) => (
          <div key={layerIndex}>
            <p className="mb-2 text-xs text-gray-600">Layer {layerIndex}</p>
            <div className="flex gap-4">
              {layerNodes.map((node) => (
                <div
                  key={node.id}
                  onClick={() =>
                    setExpandedNode(expandedNode === node.id ? null : node.id)
                  }
                  className={`flex-1 cursor-pointer rounded-lg border p-4 transition-colors ${STATUS_COLORS[node.status]}`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{node.emoji}</span>
                    <div>
                      <p className="text-sm font-medium">{node.name}</p>
                      <p className={`text-xs ${STATUS_BADGES[node.status]}`}>
                        {node.status}
                      </p>
                    </div>
                  </div>

                  {expandedNode === node.id && node.output != null && (
                    <pre className="mt-3 max-h-60 overflow-auto rounded bg-black/50 p-2 text-xs text-gray-300">
                      {JSON.stringify(node.output, null, 2) as string}
                    </pre>
                  )}
                </div>
              ))}
            </div>

            {/* Arrow connector between layers */}
            {layerIndex < layers.length - 1 && (
              <div className="flex justify-center py-2">
                <span className="text-gray-600">↓</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
