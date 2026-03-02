import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'CutPro',
  description: 'AI-powered video production pipeline',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-950 text-gray-100">
        <nav className="border-b border-gray-800 px-6 py-3">
          <div className="flex items-center gap-4">
            <a href="/" className="text-lg font-bold tracking-tight">
              CutPro
            </a>
            <span className="text-xs text-gray-500">Phase 1</span>
          </div>
        </nav>
        <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
      </body>
    </html>
  )
}
