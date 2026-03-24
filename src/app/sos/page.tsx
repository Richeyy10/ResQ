'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Zap, MapPin, Phone, AlertTriangle, Flame, Waves, ChevronLeft, Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'

const EMERGENCY_TYPES = [
  { type: 'medical', label: 'Medical', icon: <Phone size={28} />, color: '#FF3B30', desc: 'Heart attack, accident, injury' },
  { type: 'police', label: 'Police', icon: <AlertTriangle size={28} />, color: '#0A84FF', desc: 'Crime, theft, violence' },
  { type: 'fire', label: 'Fire', icon: <Flame size={28} />, color: '#FF9500', desc: 'Building fire, explosion' },
  { type: 'disaster', label: 'Disaster', icon: <Waves size={28} />, color: '#30D158', desc: 'Flood, collapse, gas leak' },
]

function generateTrackingCode() {
  const prefix = 'RSQ'
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = Math.random().toString(36).substring(2, 5).toUpperCase()
  return `${prefix}-${timestamp}-${random}`
}

export default function SOSPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [selectedType, setSelectedType] = useState('')
  const [description, setDescription] = useState('')
  const [phone, setPhone] = useState('')
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [address, setAddress] = useState('')
  const [locating, setLocating] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [trackingCode, setTrackingCode] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    detectLocation()
  }, [])

  const detectLocation = () => {
    setLocating(true)
    if (!navigator.geolocation) {
      setAddress('')
      setLocating(false)
      return
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        setLocation({ lat: latitude, lng: longitude })
        try {
          const res = await fetch(
            `https://api.mapbox.com/geocoding/v5/mapbox.places/${longitude},${latitude}.json?access_token=${process.env.NEXT_PUBLIC_MAPBOX_TOKEN}`
          )
          const data = await res.json()
          setAddress(data.features?.[0]?.place_name || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`)
        } catch {
          setAddress(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`)
        }
        setLocating(false)
      },
      () => {
        setLocation(null)
        setAddress('')
        setLocating(false)
      }
    )
  }

  const handleSubmit = async () => {
    if (!selectedType) {
      setError('Please select an emergency type.')
      return
    }
    if (!location && !address.trim()) {
      setError('Please provide your location — either allow GPS access or type it manually.')
      return
    }
    setSubmitting(true)
    setError('')
    const code = generateTrackingCode()

    const { data, error: dbError } = await supabase.from('incidents').insert({
      tracking_code: code,
      type: selectedType,
      description,
      latitude: location?.lat ?? 6.5244,
      longitude: location?.lng ?? 3.3792,
      address: address || 'Location manually entered',
      reporter_phone: phone,
      status: 'pending',
      severity: 'moderate',
    }).select().single()

    if (dbError || !data) {
      setError('Failed to submit. Please try again.')
      setSubmitting(false)
      return
    }

    // Trigger AI triage in background
    fetch('/api/triage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ incidentId: data.id }),
    })

    setTrackingCode(code)
    setStep(3)
    setSubmitting(false)
  }

  // Step 3 — Success
  if (step === 3) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center px-6 text-center"
        style={{ background: 'var(--resq-dark)' }}>
        <div className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
          style={{ background: 'rgba(48,209,88,0.15)' }}>
          <span className="text-4xl">✅</span>
        </div>
        <h1 className="text-3xl font-black mb-2">Help is on the way</h1>
        <p className="text-white/50 mb-8">Your emergency has been reported and dispatchers have been notified.</p>

        <div className="rounded-2xl p-6 border border-white/10 mb-8 w-full max-w-sm"
          style={{ background: 'rgba(255,255,255,0.04)' }}>
          <p className="text-white/50 text-sm mb-1">Your tracking code</p>
          <p className="text-2xl font-black tracking-widest" style={{ color: 'var(--resq-red)' }}>{trackingCode}</p>
          <p className="text-white/40 text-xs mt-2">Save this code to track your incident status</p>
        </div>

        <div className="flex flex-col gap-3 w-full max-w-sm">
          <Link href={`/track/${trackingCode}`}
            className="py-3 rounded-xl font-semibold text-center transition-all"
            style={{ background: 'var(--resq-red)' }}>
            Track My Incident
          </Link>
          <Link href="/"
            className="py-3 rounded-xl font-semibold text-center border border-white/20 hover:border-white/40 transition-colors">
            Back to Home
          </Link>
        </div>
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
        <span className="text-white/30 text-sm ml-auto">Step {step} of 2</span>
      </div>

      <div className="flex-1 px-6 py-8 max-w-lg mx-auto w-full">

        {/* Step 1 — Select Type */}
        {step === 1 && (
          <div className="fade-in">
            <h1 className="text-3xl font-black mb-2">What's the emergency?</h1>
            <p className="text-white/50 mb-8">Select the type of emergency you're reporting.</p>

            <div className="grid grid-cols-2 gap-4 mb-8">
              {EMERGENCY_TYPES.map((e) => (
                <button key={e.type}
                  onClick={() => setSelectedType(e.type)}
                  className="rounded-2xl p-5 border text-left transition-all hover:scale-105"
                  style={{
                    background: selectedType === e.type ? `${e.color}22` : 'rgba(255,255,255,0.04)',
                    borderColor: selectedType === e.type ? e.color : 'rgba(255,255,255,0.1)',
                  }}>
                  <div className="mb-3" style={{ color: e.color }}>{e.icon}</div>
                  <div className="font-bold text-lg">{e.label}</div>
                  <div className="text-white/40 text-xs mt-1">{e.desc}</div>
                </button>
              ))}
            </div>

            {/* Location */}
            <div className="rounded-2xl p-4 border border-white/10 mb-6"
              style={{ background: 'rgba(255,255,255,0.04)' }}>
              <div className="flex items-center gap-3 mb-3">
                <MapPin size={20} style={{ color: 'var(--resq-red)', flexShrink: 0 }} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-white/40 mb-0.5">Your location</p>
                  {locating ? (
                    <div className="flex items-center gap-2 text-white/60 text-sm">
                      <Loader2 size={14} className="animate-spin" /> Detecting...
                    </div>
                  ) : location ? (
                    <p className="text-sm text-white truncate">{address}</p>
                  ) : (
                    <p className="text-sm text-white/40">Location not detected</p>
                  )}
                </div>
                {!locating && (
                  <button onClick={detectLocation}
                    className="text-xs px-3 py-1 rounded-lg border border-white/20 hover:border-white/40 transition-colors flex-shrink-0">
                    {location ? 'Retry' : 'Detect'}
                  </button>
                )}
              </div>

              {/* Manual input when GPS fails */}
              {!location && !locating && (
                <div className="fade-in">
                  <p className="text-xs text-white/40 mb-2">
                    📍 Can't detect location? Enter it manually:
                  </p>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. 12 Broad Street, Lagos Island, Lagos"
                    className="w-full rounded-xl p-3 text-sm border border-white/10 outline-none focus:border-white/30 transition-colors"
                    style={{ background: 'rgba(255,255,255,0.06)', color: 'white' }}
                  />
                  <p className="text-xs text-white/25 mt-1.5">
                    Be as specific as possible — include street, area, and city.
                  </p>
                </div>
              )}

              {/* Override option when GPS detected */}
              {location && (
                <button
                  onClick={() => { setLocation(null); setAddress('') }}
                  className="text-xs text-white/30 hover:text-white/60 transition-colors mt-1">
                  ✏️ Enter location manually instead
                </button>
              )}
            </div>

            <button
              onClick={() => selectedType && setStep(2)}
              disabled={!selectedType}
              className="w-full py-4 rounded-2xl font-bold text-lg transition-all disabled:opacity-30"
              style={{ background: 'var(--resq-red)' }}>
              Continue
            </button>
          </div>
        )}

        {/* Step 2 — Details */}
        {step === 2 && (
          <div className="fade-in">
            <h1 className="text-3xl font-black mb-2">Add details</h1>
            <p className="text-white/50 mb-8">Help responders understand the situation.</p>

            <div className="space-y-4 mb-8">
              <div>
                <label className="text-sm text-white/60 mb-2 block">
                  Describe the emergency <span className="text-white/30">(optional)</span>
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Person collapsed near the gate, not breathing..."
                  rows={4}
                  className="w-full rounded-xl p-4 text-sm border border-white/10 outline-none focus:border-white/30 resize-none transition-colors"
                  style={{ background: 'rgba(255,255,255,0.06)', color: 'white' }}
                />
              </div>

              <div>
                <label className="text-sm text-white/60 mb-2 block">
                  Your phone number <span className="text-white/30">(optional)</span>
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 800 000 0000"
                  className="w-full rounded-xl p-4 text-sm border border-white/10 outline-none focus:border-white/30 transition-colors"
                  style={{ background: 'rgba(255,255,255,0.06)', color: 'white' }}
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl p-4 mb-4 text-sm"
                style={{ background: 'rgba(255,59,48,0.15)', color: 'var(--resq-red)' }}>
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={() => setStep(1)}
                className="flex-1 py-4 rounded-2xl font-semibold border border-white/20 hover:border-white/40 transition-colors">
                Back
              </button>
              <button onClick={handleSubmit} disabled={submitting}
                className="flex-1 py-4 rounded-2xl font-bold text-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                style={{ background: 'var(--resq-red)' }}>
                {submitting
                  ? <><Loader2 size={18} className="animate-spin" /> Sending...</>
                  : '🚨 Send SOS'}
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}