'use client'

import { useState, useEffect, JSX } from 'react'
import Link from 'next/link'
import { Zap, MapPin, Clock, Phone, AlertTriangle, Flame, Waves, Loader2, Navigation, CheckCircle } from 'lucide-react'
import { supabase, Incident, Responder } from '@/lib/supabase'

const TYPE_COLORS: Record<string, string> = {
  medical: '#FF3B30',
  police: '#0A84FF',
  fire: '#FF9500',
  disaster: '#30D158',
}

const TYPE_ICONS: Record<string, JSX.Element> = {
  medical: <Phone size={20} />,
  police: <AlertTriangle size={20} />,
  fire: <Flame size={20} />,
  disaster: <Waves size={20} />,
}

const STATUS_FLOW: Record<string, string> = {
  assigned: 'en_route',
  en_route: 'on_scene',
  on_scene: 'resolved',
}

const STATUS_LABELS: Record<string, string> = {
  assigned: 'Start Journey',
  en_route: 'Arrived On Scene',
  on_scene: 'Mark Resolved',
  resolved: 'Resolved',
}

function timeAgo(date: string) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000)
  if (seconds < 60) return `${seconds}s ago`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  return `${Math.floor(seconds / 3600)}h ago`
}

export default function ResponderPage() {
  const [responders, setResponders] = useState<Responder[]>([])
  const [selectedResponder, setSelectedResponder] = useState<Responder | null>(null)
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)

  useEffect(() => {
    fetchResponders()
  }, [])

  useEffect(() => {
    if (!selectedResponder) return
    fetchIncidents(selectedResponder.id)

    const channel = supabase
      .channel('responder-incidents')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'incidents' }, () => {
        fetchIncidents(selectedResponder.id)
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [selectedResponder])

  const fetchResponders = async () => {
    const { data } = await supabase.from('responders').select('*')
    if (data) setResponders(data)
    setLoading(false)
  }

  const fetchIncidents = async (responderId: string) => {
    const { data } = await supabase
      .from('incidents')
      .select('*')
      .eq('responder_id', responderId)
      .neq('status', 'resolved')
      .order('created_at', { ascending: false })
    if (data) setIncidents(data)
  }

  const updateStatus = async (incident: Incident) => {
    const nextStatus = STATUS_FLOW[incident.status]
    if (!nextStatus) return

    setUpdating(incident.id)

    await supabase.from('incidents').update({
      status: nextStatus,
      updated_at: new Date().toISOString(),
    }).eq('id', incident.id)

    if (nextStatus === 'resolved' && selectedResponder) {
      await supabase.from('responders').update({ status: 'available' }).eq('id', selectedResponder.id)
    }

    setUpdating(null)
    fetchIncidents(selectedResponder!.id)
  }

  // Responder selector screen
  if (!selectedResponder) {
    return (
      <main className="min-h-screen flex flex-col" style={{ background: 'var(--resq-dark)' }}>
        <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'var(--resq-red)' }}>
              <Zap size={14} fill="white" color="white" />
            </div>
            <span className="font-bold">ResQ</span>
          </Link>
          <span className="text-white/20">|</span>
          <span className="text-white/60 text-sm">Responder Login</span>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6"
            style={{ background: 'rgba(255,59,48,0.15)' }}>
            <Navigation size={32} style={{ color: 'var(--resq-red)' }} />
          </div>
          <h1 className="text-2xl font-black mb-2 text-center">Select Your Unit</h1>
          <p className="text-white/50 text-sm mb-8 text-center">Choose your responder profile to view assigned incidents</p>

          {loading ? (
            <Loader2 size={24} className="animate-spin" style={{ color: 'var(--resq-red)' }} />
          ) : (
            <div className="w-full max-w-sm space-y-3">
              {responders.map(r => (
                <button key={r.id}
                  onClick={() => setSelectedResponder(r)}
                  className="w-full flex items-center justify-between px-5 py-4 rounded-2xl border border-white/10 hover:border-white/30 transition-all hover:scale-105"
                  style={{ background: 'rgba(255,255,255,0.04)' }}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
                      style={{ background: 'rgba(255,255,255,0.08)' }}>
                      {r.status === 'available' ? '🟢' : r.status === 'busy' ? '🔴' : '⚫'}
                    </div>
                    <div className="text-left">
                      <p className="font-semibold">{r.name}</p>
                      <p className="text-white/40 text-xs capitalize">{r.status}</p>
                    </div>
                  </div>
                  <span className="text-white/30 text-xs px-2 py-1 rounded-lg border border-white/10 capitalize">
                    {r.status}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen flex flex-col" style={{ background: 'var(--resq-dark)' }}>

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'var(--resq-red)' }}>
              <Zap size={14} fill="white" color="white" />
            </div>
            <span className="font-bold">ResQ</span>
          </Link>
          <span className="text-white/20">|</span>
          <span className="text-white/60 text-sm">{selectedResponder.name}</span>
        </div>
        <button onClick={() => setSelectedResponder(null)}
          className="text-xs px-3 py-1.5 rounded-lg border border-white/20 hover:border-white/40 transition-colors text-white/60">
          Switch Unit
        </button>
      </div>

      <div className="flex-1 px-6 py-8 max-w-lg mx-auto w-full">

        {/* Status Card */}
        <div className="rounded-2xl p-5 border border-white/10 mb-6 flex items-center gap-4"
          style={{ background: 'rgba(255,255,255,0.04)' }}>
          <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
            style={{ background: 'rgba(255,255,255,0.08)' }}>
            {selectedResponder.status === 'available' ? '🟢' : selectedResponder.status === 'busy' ? '🔴' : '⚫'}
          </div>
          <div>
            <p className="font-bold text-lg">{selectedResponder.name}</p>
            <p className="text-white/50 text-sm capitalize">Status: <span className="text-white">{selectedResponder.status}</span></p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-white/30 text-xs">Assigned</p>
            <p className="font-bold text-2xl" style={{ color: 'var(--resq-red)' }}>{incidents.length}</p>
          </div>
        </div>

        {/* Incidents */}
        <h2 className="font-bold text-lg mb-4">Active Assignments</h2>

        {incidents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-white/30">
            <CheckCircle size={40} className="mb-3" />
            <p className="font-semibold">No active assignments</p>
            <p className="text-sm mt-1">You're all clear</p>
          </div>
        ) : (
          <div className="space-y-4">
            {incidents.map(incident => (
              <div key={incident.id}
                className="rounded-2xl p-5 border border-white/10 fade-in"
                style={{ background: 'rgba(255,255,255,0.04)' }}>

                {/* Incident Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{ background: `${TYPE_COLORS[incident.type]}22`, color: TYPE_COLORS[incident.type] }}>
                      {TYPE_ICONS[incident.type]}
                    </div>
                    <div>
                      <p className="font-bold capitalize">{incident.type} Emergency</p>
                      <p className="text-white/40 text-xs font-mono">{incident.tracking_code}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-bold severity-${incident.severity}`}>
                    {incident.severity.toUpperCase()}
                  </span>
                </div>

                {/* Description */}
                {incident.description && (
                  <p className="text-white/60 text-sm mb-4 leading-relaxed">{incident.description}</p>
                )}

                {/* Location */}
                <div className="flex items-center gap-2 text-white/40 text-xs mb-4">
                  <MapPin size={12} />
                  <span>{incident.address}</span>
                </div>

                {/* Time */}
                <div className="flex items-center gap-2 text-white/40 text-xs mb-5">
                  <Clock size={12} />
                  <span>Reported {timeAgo(incident.created_at)}</span>
                </div>

                {/* Current Status */}
                <div className="flex items-center gap-2 mb-4">
                  <span className={`text-xs px-3 py-1 rounded-full status-${incident.status} text-white font-semibold`}>
                    {incident.status.replace('_', ' ').toUpperCase()}
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  {STATUS_FLOW[incident.status] && (
                    <button
                      onClick={() => updateStatus(incident)}
                      disabled={updating === incident.id}
                      className="flex-1 py-3 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2"
                      style={{ background: 'var(--resq-red)' }}>
                      {updating === incident.id
                        ? <Loader2 size={16} className="animate-spin" />
                        : STATUS_LABELS[incident.status]}
                    </button>
                  )}
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${incident.latitude},${incident.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-3 rounded-xl border border-white/20 hover:border-white/40 transition-colors text-sm font-semibold">
                    <Navigation size={16} />
                    Navigate
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}