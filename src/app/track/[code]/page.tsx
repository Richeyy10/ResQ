'use client'

import { useState, useEffect, JSX } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Zap, MapPin, Clock, ChevronLeft, Loader2, Phone, AlertTriangle, Flame, Waves } from 'lucide-react'
import { supabase, Incident } from '@/lib/supabase'

const STATUS_STEPS = [
  { key: 'pending', label: 'Report Received', desc: 'Your emergency has been logged' },
  { key: 'assigned', label: 'Responder Assigned', desc: 'A unit has been dispatched' },
  { key: 'en_route', label: 'On The Way', desc: 'Responder is heading to you' },
  { key: 'on_scene', label: 'On Scene', desc: 'Responder has arrived' },
  { key: 'resolved', label: 'Resolved', desc: 'Incident has been closed' },
]

const TYPE_ICONS: Record<string, JSX.Element> = {
  medical: <Phone size={20} />,
  police: <AlertTriangle size={20} />,
  fire: <Flame size={20} />,
  disaster: <Waves size={20} />,
}

const TYPE_COLORS: Record<string, string> = {
  medical: '#FF3B30',
  police: '#0A84FF',
  fire: '#FF9500',
  disaster: '#30D158',
}

function timeAgo(date: string) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000)
  if (seconds < 60) return `${seconds}s ago`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  return `${Math.floor(seconds / 3600)}h ago`
}

export default function TrackPage() {
  const { code } = useParams()
  const [incident, setIncident] = useState<Incident | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    fetchIncident()

    // Realtime updates
    const channel = supabase
      .channel('track-incident')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'incidents',
        filter: `tracking_code=eq.${code}`,
      }, (payload) => {
        setIncident(payload.new as Incident)
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [code])

  const fetchIncident = async () => {
    const { data, error } = await supabase
      .from('incidents')
      .select('*')
      .eq('tracking_code', code)
      .single()

    if (error || !data) {
      setNotFound(true)
    } else {
      setIncident(data)
    }
    setLoading(false)
  }

  const currentStepIndex = STATUS_STEPS.findIndex(s => s.key === incident?.status)

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center" style={{ background: 'var(--resq-dark)' }}>
        <div className="flex flex-col items-center gap-4">
          <Loader2 size={32} className="animate-spin" style={{ color: 'var(--resq-red)' }} />
          <p className="text-white/50">Loading incident...</p>
        </div>
      </main>
    )
  }

  if (notFound) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center px-6 text-center"
        style={{ background: 'var(--resq-dark)' }}>
        <p className="text-5xl mb-4">🔍</p>
        <h1 className="text-2xl font-black mb-2">Incident Not Found</h1>
        <p className="text-white/50 mb-8">No incident found with tracking code <span className="text-white font-mono">{code}</span></p>
        <Link href="/sos" className="px-6 py-3 rounded-xl font-semibold" style={{ background: 'var(--resq-red)' }}>
          Report New Emergency
        </Link>
      </main>
    )
  }

  return (
    <main className="min-h-screen flex flex-col" style={{ background: 'var(--resq-dark)' }}>

      {/* Header */}
      <div className="flex items-center gap-4 px-6 py-5 border-b border-white/10">
        <Link href="/" className="text-white/50 hover:text-white transition-colors">
          <ChevronLeft size={24} />
        </Link>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'var(--resq-red)' }}>
            <Zap size={14} fill="white" color="white" />
          </div>
          <span className="font-bold">ResQ</span>
        </div>
        <span className="text-white/30 text-sm ml-auto font-mono">{code}</span>
      </div>

      <div className="flex-1 px-6 py-8 max-w-lg mx-auto w-full fade-in">

        {/* Incident Card */}
        <div className="rounded-2xl p-5 border border-white/10 mb-6"
          style={{ background: 'rgba(255,255,255,0.04)' }}>
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{
                  background: `${TYPE_COLORS[incident!.type]}22`,
                  color: TYPE_COLORS[incident!.type]
                }}>
                {TYPE_ICONS[incident!.type]}
              </div>
              <div>
                <p className="font-bold capitalize">{incident!.type} Emergency</p>
                <p className="text-white/40 text-xs flex items-center gap-1">
                  <Clock size={10} /> {timeAgo(incident!.created_at)}
                </p>
              </div>
            </div>
            <span className={`text-xs font-semibold px-2 py-1 rounded-lg severity-${incident!.severity}`}
              style={{ background: 'rgba(255,255,255,0.08)' }}>
              {incident!.severity.toUpperCase()}
            </span>
          </div>

          {incident!.description && (
            <p className="text-white/60 text-sm mb-4 leading-relaxed">{incident!.description}</p>
          )}

          <div className="flex items-center gap-2 text-white/40 text-xs">
            <MapPin size={12} />
            <span className="truncate">{incident!.address}</span>
          </div>
        </div>

        {/* Status Timeline */}
        <h2 className="font-bold text-lg mb-4">Response Status</h2>
        <div className="space-y-1 mb-8">
          {STATUS_STEPS.map((step, index) => {
            const isCompleted = index <= currentStepIndex
            const isCurrent = index === currentStepIndex
            const isLast = index === STATUS_STEPS.length - 1

            return (
              <div key={step.key} className="flex gap-4">
                {/* Line + Dot */}
                <div className="flex flex-col items-center">
                  <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 transition-all ${isCurrent ? 'scale-125' : ''}`}
                    style={{
                      background: isCompleted ? 'var(--resq-red)' : 'transparent',
                      borderColor: isCompleted ? 'var(--resq-red)' : 'rgba(255,255,255,0.2)',
                    }} />
                  {!isLast && (
                    <div className="w-0.5 h-8 mt-1"
                      style={{ background: index < currentStepIndex ? 'var(--resq-red)' : 'rgba(255,255,255,0.1)' }} />
                  )}
                </div>

                {/* Content */}
                <div className="pb-6">
                  <p className={`font-semibold text-sm ${isCompleted ? 'text-white' : 'text-white/30'}`}>
                    {step.label}
                    {isCurrent && (
                      <span className="ml-2 text-xs px-2 py-0.5 rounded-full animate-pulse"
                        style={{ background: 'rgba(255,59,48,0.2)', color: 'var(--resq-red)' }}>
                        Current
                      </span>
                    )}
                  </p>
                  <p className={`text-xs mt-0.5 ${isCompleted ? 'text-white/50' : 'text-white/20'}`}>
                    {step.desc}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        {/* AI Summary */}
        {incident!.ai_summary && (
          <div className="rounded-2xl p-5 border border-white/10 mb-6"
            style={{ background: 'rgba(255,255,255,0.04)' }}>
            <p className="text-xs text-white/40 mb-2">🤖 AI Assessment</p>
            <p className="text-sm text-white/70 leading-relaxed">{incident!.ai_summary}</p>
          </div>
        )}

        <Link href="/sos"
          className="block w-full py-4 rounded-2xl font-bold text-center transition-all"
          style={{ background: 'var(--resq-red)' }}>
          Report Another Emergency
        </Link>
      </div>
    </main>
  )
}