'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'

export default function ScriptPage() {
  const params = useParams()
  const router = useRouter()
  const projectId = params.id as string

  const [script, setScript] = useState('')
  const [project, setProject] = useState<{ title: string; locale: string } | null>(null)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    fetch(`/api/projects/${projectId}`)
      .then((r) => r.json())
      .then((data) => {
        setProject(data.project)
        if (data.project?.scripts?.[0]?.content) {
          setScript(data.project.scripts[0].content)
        }
      })
  }, [projectId])

  async function runPipeline() {
    if (!script.trim()) return
    setRunning(true)
    try {
      const res = await fetch('/api/pipeline/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          scriptContent: script,
          locale: project?.locale || 'zh',
        }),
      })
      const data = await res.json()
      if (data.executionId) {
        router.push(`/projects/${projectId}/pipeline?executionId=${data.executionId}`)
      }
    } finally {
      setRunning(false)
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <a href="/" className="text-sm text-gray-500 hover:text-gray-300">
            &larr; Projects
          </a>
          <h1 className="mt-1 text-2xl font-bold">{project?.title || 'Loading...'}</h1>
        </div>
        <button
          onClick={runPipeline}
          disabled={running || !script.trim()}
          className="rounded-lg bg-green-600 px-6 py-2 text-sm font-medium hover:bg-green-500 disabled:opacity-50"
        >
          {running ? 'Starting...' : 'Run Pipeline'}
        </button>
      </div>

      <textarea
        value={script}
        onChange={(e) => setScript(e.target.value)}
        placeholder="Paste or type your script here..."
        className="h-[60vh] w-full rounded-lg border border-gray-700 bg-gray-900 p-4 font-mono text-sm leading-relaxed focus:border-blue-500 focus:outline-none"
      />
    </div>
  )
}
