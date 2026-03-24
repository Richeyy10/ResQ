import Link from 'next/link'
import { Zap } from 'lucide-react'

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 text-center"
      style={{ background: 'var(--resq-dark)' }}>
      <div className="flex items-center gap-2 mb-12">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: 'var(--resq-red)' }}>
          <Zap size={18} fill="white" color="white" />
        </div>
        <span className="text-xl font-bold tracking-tight">ResQ</span>
      </div>

      <p className="text-8xl font-black mb-4" style={{ color: 'var(--resq-red)' }}>404</p>
      <h1 className="text-2xl font-black mb-3">Page Not Found</h1>
      <p className="text-white/50 mb-8 max-w-sm">
        The page you're looking for doesn't exist. If this is an emergency, report it immediately.
      </p>

      <div className="flex flex-col sm:flex-row gap-3">
        <Link href="/sos"
          className="px-6 py-3 rounded-xl font-semibold transition-all pulse-red"
          style={{ background: 'var(--resq-red)' }}>
          🚨 Report Emergency
        </Link>
        <Link href="/"
          className="px-6 py-3 rounded-xl font-semibold border border-white/20 hover:border-white/40 transition-colors">
          Back to Home
        </Link>
      </div>
    </main>
  )
}