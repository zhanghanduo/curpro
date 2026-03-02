'use client'

import { useEffect, useState } from 'react'

type Project = {
  id: string
  title: string
  locale: string
  createdAt: string
}

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(true)

  async function loadProjects() {
    const res = await fetch('/api/projects')
    const data = await res.json()
    setProjects(data.projects || [])
    setLoading(false)
  }

  useEffect(() => { void loadProjects() }, [])

  async function createProject() {
    if (!title.trim()) return
    await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    })
    setTitle('')
    await loadProjects()
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Projects</h1>

      <div className="mb-8 flex gap-3">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New project title..."
          className="flex-1 rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none"
          onKeyDown={(e) => e.key === 'Enter' && createProject()}
        />
        <button
          onClick={createProject}
          className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium hover:bg-blue-500"
        >
          Create
        </button>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : projects.length === 0 ? (
        <p className="text-gray-500">No projects yet. Create one to get started.</p>
      ) : (
        <div className="space-y-3">
          {projects.map((project) => (
            <a
              key={project.id}
              href={`/projects/${project.id}/script`}
              className="block rounded-lg border border-gray-800 p-4 hover:border-gray-600"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-medium">{project.title}</h2>
                <span className="text-xs text-gray-500">
                  {new Date(project.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-500">
                Locale: {project.locale}
              </p>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
