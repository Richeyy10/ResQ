'use client'

import { useState, useEffect, JSX } from 'react'
import Link from 'next/link'
import { Zap, TrendingUp, Users, AlertTriangle, CheckCircle, Clock, Phone, Flame, Waves, Loader2 } from 'lucide-react'
import { supabase, Incident } from '@/lib/supabase'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid
} from 'recharts'

const TYPE_COLORS: Record<string, string> = {
  medical: '#FF3B30',
  police: '#0A84FF',
  fire: '#FF9500',
  disaster: '#30D158',
}

const STATUS_COLORS: Record<string, string> = {
  pending: '#FF9500',
  assigned: '#0A84FF',
  en_route: '#BF5AF2',
  on_scene: '#FF3B30',
  resolved: '#30D158',
}

function formatHour(dateStr: string) {
  return new Date(dateStr).getHours() + ':00'
}

export default function AdminPage() {
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('24h')

  useEffect(() => {
    fetchIncidents()

    const channel = supabase
      .channel('admin-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'incidents' }, () => {
        fetchIncidents()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [timeRange])

  const fetchIncidents = async () => {
    const since = new Date()
    if (timeRange === '24h') since.setHours(since.getHours() - 24)
    else if (timeRange === '7d') since.setDate(since.getDate() - 7)
    else since.setDate(since.getDate() - 30)

    const { data } = await supabase
      .from('incidents')
      .select('*')
      .gte('created_at', since.toISOString())
      .order('created_at', { ascending: true })

    if (data) setIncidents(data)
    setLoading(false)
  }

  // Stats
  const total = incidents.length
  const resolved = incidents.filter(i => i.status === 'resolved').length
  const active = incidents.filter(i => i.status !== 'resolved').length
  const critical = incidents.filter(i => i.severity === 'critical').length
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0

  // By type
  const byType = ['medical', 'police', 'fire', 'disaster'].map(type => ({
    name: type.charAt(0).toUpperCase() + type.slice(1),
    value: incidents.filter(i => i.type === type).length,
    color: TYPE_COLORS[type],
  }))

  // By status
  const byStatus = ['pending', 'assigned', 'en_route', 'on_scene', 'resolved'].map(status => ({
    name: status.replace('_', ' '),
    value: incidents.filter(i => i.status === status).length,
    color: STATUS_COLORS[status],
  }))

  // By hour (last 24h)
  const byHour = Array.from({ length: 24 }, (_, i) => {
    const hour = i
    return {
      hour: `${hour}:00`,
      count: incidents.filter(inc => new Date(inc.created_at).getHours() === hour).length,
    }
  })

  // Recent incidents
  const recent = [...incidents].reverse().slice(0, 5)

  const StatCard = ({ icon, label, value, color, sub }: {
    icon: JSX.Element, label: string, value: number | string, color: string, sub?: string
  }) => (
    <div className="rounded-2xl p-5 border border-white/10" style={{ background: 'rgba(255,255,255,0.04)' }}>
      <div className="flex items-center justify-between mb-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: `${color}22`, color }}>
          {icon}
        </div>
        {sub && <span className="text-xs text-white/30">{sub}</span>}
      </div>
      <p className="text-3xl font-black mb-1" style={{ color }}>{value}</p>
      <p className="text-white/50 text-sm">{label}</p>
    </div>
  )

  return (
    <main className="min-h-screen flex flex-col" style={{ background: 'var(--resq-dark)' }}>

      {/* Header */}
      <div className="flex items-center justify-between px-8 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'var(--resq-red)' }}>
              <Zap size={14} fill="white" color="white" />
            </div>
            <span className="font-bold">ResQ</span>
          </Link>
          <span className="text-white/20">|</span>
          <span className="text-white/60 text-sm">Admin Dashboard</span>
        </div>

        {/* Time Range */}
        <div className="flex items-center gap-1 p-1 rounded-xl border border-white/10"
          style={{ background: 'rgba(255,255,255,0.04)' }}>
          {(['24h', '7d', '30d'] as const).map(t => (
            <button key={t}
              onClick={() => setTimeRange(t)}
              className="px-4 py-1.5 rounded-lg text-sm font-semibold transition-all"
              style={{
                background: timeRange === t ? 'var(--resq-red)' : 'transparent',
                color: timeRange === t ? 'white' : 'rgba(255,255,255,0.4)',
              }}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 size={32} className="animate-spin" style={{ color: 'var(--resq-red)' }} />
        </div>
      ) : (
        <div className="flex-1 p-8 overflow-y-auto">

          {/* Stat Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <StatCard icon={<TrendingUp size={20} />} label="Total Incidents" value={total} color="#0A84FF" />
            <StatCard icon={<AlertTriangle size={20} />} label="Active Incidents" value={active} color="var(--resq-red)" />
            <StatCard icon={<CheckCircle size={20} />} label="Resolved" value={resolved} color="var(--resq-green)" sub={`${resolutionRate}%`} />
            <StatCard icon={<Clock size={20} />} label="Critical" value={critical} color="var(--resq-orange)" />
          </div>

          {/* Charts Row 1 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">

            {/* Incidents by Hour */}
            <div className="rounded-2xl p-6 border border-white/10" style={{ background: 'rgba(255,255,255,0.04)' }}>
              <h3 className="font-bold mb-4">Incidents by Hour</h3>
              {incidents.length === 0 ? (
                <div className="flex items-center justify-center h-40 text-white/30 text-sm">No data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={byHour}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="hour" tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }} interval={3} />
                    <YAxis tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{ background: '#1C1C1E', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                      labelStyle={{ color: 'white' }}
                      itemStyle={{ color: 'var(--resq-red)' }}
                    />
                    <Bar dataKey="count" fill="var(--resq-red)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* By Type Pie */}
            <div className="rounded-2xl p-6 border border-white/10" style={{ background: 'rgba(255,255,255,0.04)' }}>
              <h3 className="font-bold mb-4">Incidents by Type</h3>
              {incidents.length === 0 ? (
                <div className="flex items-center justify-center h-40 text-white/30 text-sm">No data yet</div>
              ) : (
                <div className="flex items-center gap-6">
                  <ResponsiveContainer width="60%" height={200}>
                    <PieChart>
                      <Pie data={byType} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                        dataKey="value" paddingAngle={3}>
                        {byType.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ background: '#1C1C1E', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                        itemStyle={{ color: 'white' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-2">
                    {byType.map((t, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm">
                        <div className="w-3 h-3 rounded-full" style={{ background: t.color }} />
                        <span className="text-white/60">{t.name}</span>
                        <span className="font-bold ml-auto">{t.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">

            {/* By Status */}
            <div className="rounded-2xl p-6 border border-white/10" style={{ background: 'rgba(255,255,255,0.04)' }}>
              <h3 className="font-bold mb-4">Incidents by Status</h3>
              {incidents.length === 0 ? (
                <div className="flex items-center justify-center h-40 text-white/30 text-sm">No data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={byStatus} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis type="number" tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }} />
                    <YAxis dataKey="name" type="category" tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }} width={70} />
                    <Tooltip
                      contentStyle={{ background: '#1C1C1E', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                      labelStyle={{ color: 'white' }}
                    />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                      {byStatus.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Recent Incidents */}
            <div className="rounded-2xl p-6 border border-white/10" style={{ background: 'rgba(255,255,255,0.04)' }}>
              <h3 className="font-bold mb-4">Recent Incidents</h3>
              {recent.length === 0 ? (
                <div className="flex items-center justify-center h-40 text-white/30 text-sm">No incidents yet</div>
              ) : (
                <div className="space-y-3">
                  {recent.map(inc => (
                    <div key={inc.id} className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: `${TYPE_COLORS[inc.type]}22`, color: TYPE_COLORS[inc.type] }}>
                        {inc.type === 'medical' ? <Phone size={14} /> :
                          inc.type === 'police' ? <AlertTriangle size={14} /> :
                          inc.type === 'fire' ? <Flame size={14} /> : <Waves size={14} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold capitalize">{inc.type} — <span className="font-mono text-white/40 text-xs">{inc.tracking_code}</span></p>
                        <p className="text-white/40 text-xs truncate">{inc.address}</p>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-full status-${inc.status} text-white flex-shrink-0`}>
                        {inc.status.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Resolution Rate Bar */}
          <div className="rounded-2xl p-6 border border-white/10" style={{ background: 'rgba(255,255,255,0.04)' }}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold">Resolution Rate</h3>
              <span className="text-2xl font-black" style={{ color: 'var(--resq-green)' }}>{resolutionRate}%</span>
            </div>
            <div className="w-full h-3 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
              <div className="h-full rounded-full transition-all duration-1000"
                style={{ width: `${resolutionRate}%`, background: 'var(--resq-green)' }} />
            </div>
            <div className="flex justify-between text-xs text-white/30 mt-2">
              <span>{resolved} resolved</span>
              <span>{active} still active</span>
            </div>
          </div>

        </div>
      )}
    </main>
  )
}