'use client'

import { useState, useEffect, useRef, JSX } from 'react'
import Link from 'next/link'
import { Zap, MapPin, Clock, Phone, AlertTriangle, Flame, Waves, Loader2, CheckCircle, X } from 'lucide-react'
import { supabase, Incident, Responder } from '@/lib/supabase'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!

const TYPE_COLORS: Record<string, string> = {
  medical: '#FF3B30',
  police: '#0A84FF',
  fire: '#FF9500',
  disaster: '#30D158',
}

const TYPE_ICONS: Record<string, JSX.Element> = {
  medical: <Phone size={16} />,
  police: <AlertTriangle size={16} />,
  fire: <Flame size={16} />,
  disaster: <Waves size={16} />,
}

function timeAgo(date: string) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000)
  if (seconds < 60) return `${seconds}s ago`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  return `${Math.floor(seconds / 3600)}h ago`
}

export default function DispatchPage() {
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<mapboxgl.Map | null>(null)
  const markers = useRef<Record<string, mapboxgl.Marker>>({})

  const [incidents, setIncidents] = useState<Incident[]>([])
  const [responders, setResponders] = useState<Responder[]>([])
  const [selected, setSelected] = useState<Incident | null>(null)
  const [loading, setLoading] = useState(true)
  const [assigning, setAssigning] = useState(false)
  const [filter, setFilter] = useState<string>('all')

  useEffect(() => {
    fetchData()
    initMap()

    const channel = supabase
      .channel('dispatch-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'incidents' }, () => {
        fetchData()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  useEffect(() => {
    if (!map.current) return
    updateMarkers()
  }, [incidents])

  const initMap = () => {
    if (!mapContainer.current || map.current) return
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [3.3792, 6.5244],
      zoom: 11,
    })
    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right')
  }

  const updateMarkers = () => {
    if (!map.current) return

    // Remove old markers
    Object.values(markers.current).forEach(m => m.remove())
    markers.current = {}

    incidents.forEach(incident => {
      const el = document.createElement('div')
      el.style.cssText = `
        width: 36px; height: 36px; border-radius: 50%;
        background: ${TYPE_COLORS[incident.type]};
        border: 3px solid white;
        cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        font-size: 14px;
        box-shadow: 0 0 0 4px ${TYPE_COLORS[incident.type]}44;
        transition: transform 0.2s;
      `
      el.innerHTML = incident.type === 'medical' ? '🚑' :
        incident.type === 'police' ? '🚔' :
        incident.type === 'fire' ? '🚒' : '⚠️'

      el.addEventListener('click', () => setSelected(incident))

      const marker = new mapboxgl.Marker(el)
        .setLngLat([incident.longitude, incident.latitude])
        .addTo(map.current!)

      markers.current[incident.id] = marker
    })
  }

  const fetchData = async () => {
    const [incRes, respRes] = await Promise.all([
      supabase.from('incidents').select('*').neq('status', 'resolved').order('created_at', { ascending: false }),
      supabase.from('responders').select('*').eq('status', 'available'),
    ])
    if (incRes.data) setIncidents(incRes.data)
    if (respRes.data) setResponders(respRes.data)
    setLoading(false)
  }

  const assignResponder = async (incidentId: string, responderId: string) => {
    setAssigning(true)
    await supabase.from('incidents').update({
      responder_id: responderId,
      status: 'assigned',
      updated_at: new Date().toISOString(),
    }).eq('id', incidentId)

    await supabase.from('responders').update({ status: 'busy' }).eq('id', responderId)

    setSelected(null)
    setAssigning(false)
    fetchData()
  }

  const resolveIncident = async (incidentId: string) => {
    await supabase.from('incidents').update({
      status: 'resolved',
      updated_at: new Date().toISOString(),
    }).eq('id', incidentId)
    setSelected(null)
    fetchData()
  }

  const filtered = filter === 'all' ? incidents : incidents.filter(i => i.type === filter)

  return (
    <main className="h-screen flex flex-col overflow-hidden" style={{ background: 'var(--resq-dark)' }}>

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 flex-shrink-0">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'var(--resq-red)' }}>
              <Zap size={14} fill="white" color="white" />
            </div>
            <span className="font-bold">ResQ</span>
          </Link>
          <span className="text-white/20">|</span>
          <span className="text-white/60 text-sm">Dispatch Center</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm">
            <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: 'var(--resq-green)' }}></span>
            <span className="text-white/50">Live</span>
          </div>
          <div className="px-3 py-1 rounded-lg text-sm font-semibold"
            style={{ background: 'rgba(255,59,48,0.15)', color: 'var(--resq-red)' }}>
            {incidents.length} Active
          </div>
          <div className="px-3 py-1 rounded-lg text-sm"
            style={{ background: 'rgba(48,209,88,0.15)', color: 'var(--resq-green)' }}>
            {responders.length} Available
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">

        {/* Sidebar */}
        <div className="w-80 flex-shrink-0 border-r border-white/10 flex flex-col overflow-hidden">

          {/* Filter tabs */}
          <div className="flex gap-1 p-3 border-b border-white/10">
            {['all', 'medical', 'police', 'fire', 'disaster'].map(f => (
              <button key={f}
                onClick={() => setFilter(f)}
                className="flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all"
                style={{
                  background: filter === f ? (f === 'all' ? 'var(--resq-red)' : TYPE_COLORS[f]) : 'rgba(255,255,255,0.06)',
                  color: filter === f ? 'white' : 'rgba(255,255,255,0.4)',
                }}>
                {f}
              </button>
            ))}
          </div>

          {/* Incident list */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 size={24} className="animate-spin text-white/30" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 text-white/30">
                <CheckCircle size={32} className="mb-2" />
                <p className="text-sm">No active incidents</p>
              </div>
            ) : (
              filtered.map(incident => (
                <button key={incident.id}
                  onClick={() => {
                    setSelected(incident)
                    map.current?.flyTo({ center: [incident.longitude, incident.latitude], zoom: 14 })
                  }}
                  className="w-full text-left p-4 border-b border-white/5 hover:bg-white/5 transition-colors"
                  style={{ background: selected?.id === incident.id ? 'rgba(255,255,255,0.08)' : '' }}>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ background: `${TYPE_COLORS[incident.type]}22`, color: TYPE_COLORS[incident.type] }}>
                      {TYPE_ICONS[incident.type]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-sm capitalize">{incident.type}</span>
                        <span className={`text-xs severity-${incident.severity}`}>{incident.severity}</span>
                      </div>
                      <p className="text-white/40 text-xs truncate mb-1">{incident.address}</p>
                      <div className="flex items-center justify-between">
                        <span className={`text-xs px-2 py-0.5 rounded-full status-${incident.status}`}
                          style={{ color: 'white' }}>
                          {incident.status.replace('_', ' ')}
                        </span>
                        <span className="text-white/30 text-xs flex items-center gap-1">
                          <Clock size={10} />{timeAgo(incident.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Map */}
        <div className="flex-1 relative">
          <div ref={mapContainer} className="w-full h-full" />

          {/* Selected incident panel */}
          {selected && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-full max-w-md px-4">
              <div className="rounded-2xl p-5 border border-white/20 shadow-2xl fade-in"
                style={{ background: 'rgba(28,28,30,0.95)', backdropFilter: 'blur(20px)' }}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{ background: `${TYPE_COLORS[selected.type]}22`, color: TYPE_COLORS[selected.type] }}>
                      {TYPE_ICONS[selected.type]}
                    </div>
                    <div>
                      <p className="font-bold capitalize">{selected.type} Emergency</p>
                      <p className="text-white/40 text-xs font-mono">{selected.tracking_code}</p>
                    </div>
                  </div>
                  <button onClick={() => setSelected(null)} className="text-white/40 hover:text-white transition-colors">
                    <X size={20} />
                  </button>
                </div>

                {selected.description && (
                  <p className="text-white/60 text-sm mb-4 leading-relaxed">{selected.description}</p>
                )}

                <div className="flex items-center gap-2 text-white/40 text-xs mb-4">
                  <MapPin size={12} />
                  <span>{selected.address}</span>
                </div>

                {selected.status === 'pending' && responders.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs text-white/50 mb-2">Assign a responder:</p>
                    <div className="space-y-2">
                      {responders.slice(0, 3).map(r => (
                        <button key={r.id}
                          onClick={() => assignResponder(selected.id, r.id)}
                          disabled={assigning}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-white/10 hover:border-white/30 transition-colors text-sm">
                          <span>{r.name}</span>
                          <span className="text-xs px-2 py-0.5 rounded-full"
                            style={{ background: 'rgba(48,209,88,0.15)', color: 'var(--resq-green)' }}>
                            Available
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <button onClick={() => resolveIncident(selected.id)}
                    className="flex-1 py-2.5 rounded-xl text-sm font-semibold border border-white/20 hover:border-white/40 transition-colors">
                    Mark Resolved
                  </button>
                  <Link href={`/track/${selected.tracking_code}`}
                    className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-center transition-all"
                    style={{ background: 'var(--resq-red)' }}>
                    Full Details
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}