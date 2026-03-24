import { Zap } from 'lucide-react'

export default function Loading() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center"
      style={{ background: 'var(--resq-dark)' }}>
      <div className="flex items-center gap-2 mb-6">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center animate-pulse"
          style={{ background: 'var(--resq-red)' }}>
          <Zap size={18} fill="white" color="white" />
        </div>
        <span className="text-xl font-bold tracking-tight">ResQ</span>
      </div>
      <div className="flex gap-1">
        {[0, 1, 2].map(i => (
          <div key={i}
            className="w-2 h-2 rounded-full animate-bounce"
            style={{
              background: 'var(--resq-red)',
              animationDelay: `${i * 0.15}s`
            }} />
        ))}
      </div>
    </main>
  )
}