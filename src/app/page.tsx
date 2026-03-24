import Link from 'next/link'
import { Shield, Zap, MapPin, Phone } from 'lucide-react'

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col bg-[var(--resq-dark)] text-white">

  {/* NAVBAR */}
  <nav className="flex items-center justify-between px-5 sm:px-8 lg:px-16 py-4 border-b border-white/10">
    
    {/* Logo */}
    <div className="flex items-center gap-2.5">
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center"
        style={{ background: 'var(--resq-red)', boxShadow: '0 0 18px rgba(255,59,48,0.4)' }}
      >
        <Zap size={18} fill="white" />
      </div>
      <span className="text-lg sm:text-xl font-extrabold">ResQ</span>
    </div>

    {/* Desktop Nav */}
    <div className="hidden md:flex items-center gap-2">
      {['Dispatch', 'Responder', 'Admin'].map((label) => (
        <Link
          key={label}
          href={`/${label.toLowerCase()}`}
          className="text-sm text-white/60 hover:text-white px-4 py-2 rounded-lg hover:bg-white/5 transition"
        >
          {label}
        </Link>
      ))}
    </div>

    {/* CTA */}
    <Link
      href="/sos"
      className="text-xs sm:text-sm font-bold px-4 sm:px-5 py-2 sm:py-2.5 rounded-3xl transition hover:opacity-90"
      style={{ background: 'var(--resq-red)' }}
    >
      Report
    </Link>
  </nav>


  {/* HERO */}
  <section className="flex-1 flex flex-col items-center justify-center text-center px-5 sm:px-8 py-20 sm:py-28">

    {/* Badge */}
    <div
      className="mb-6 px-4 py-1.5 text-[10px] sm:text-xs rounded-full border border-white/10 uppercase tracking-widest"
      style={{ background: 'rgba(255,59,48,0.12)', color: 'var(--resq-red)' }}
    >
      Live Emergency Network — Nigeria
    </div>

    {/* Heading */}
    <h1 className="font-black leading-tight mb-5 text-[clamp(2.5rem,8vw,5.5rem)]">
      Every second <br />
      <span style={{ color: 'var(--resq-red)' }}>counts.</span>
    </h1>

    {/* Subtext */}
    <p className="text-sm sm:text-base text-white/60 max-w-md sm:max-w-lg mb-10 leading-relaxed">
      ResQ connects citizens to emergency responders in real time.
      Report incidents, track responses, and save lives — all in one platform.
    </p>

    {/* Buttons */}
    <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">

      <Link
        href="/sos"
        className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-3.5 rounded-3xl font-semibold hover:scale-105 transition"
        style={{ background: 'var(--resq-red)' }}
      >
        <Phone size={16} />
        Report Emergency
      </Link>

      <Link
        href="/dispatch"
        className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-3.5 rounded-3xl border border-white/20 hover:bg-white/5 transition"
      >
        <MapPin size={16} />
        Live Map
      </Link>
    </div>
  </section>


  {/* FEATURES */}
  <section className="px-5 sm:px-8 lg:px-16 pb-20">

    <p className="text-center text-[10px] sm:text-xs uppercase tracking-widest text-white/30 mb-8">
      How it works
    </p>

    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">

      {[
        {
          icon: <Phone size={18} />,
          title: 'One-Tap SOS',
          desc: 'Report any emergency instantly. GPS auto-detected.',
          color: 'var(--resq-red)',
        },
        {
          icon: <MapPin size={18} />,
          title: 'Live Dispatch',
          desc: 'Incidents appear in real time for responders.',
          color: 'var(--resq-blue)',
        },
        {
          icon: <Shield size={18} />,
          title: 'AI Triage',
          desc: 'Automatically routes emergencies to the right service.',
          color: 'var(--resq-orange)',
        },
      ].map((f, i) => (
        <div
          key={i}
          className="p-6 sm:p-8 rounded-2xl border border-white/10 hover:border-white/20 transition text-center"
          style={{ background: 'rgba(255,255,255,0.04)' }}
        >
          <div
            className="w-11 h-11 mx-auto rounded-xl flex items-center justify-center mb-4"
            style={{ background: `${f.color}22`, color: f.color }}
          >
            {f.icon}
          </div>

          <h3 className="font-semibold mb-2">{f.title}</h3>
          <p className="text-sm text-white/50 leading-relaxed">{f.desc}</p>
        </div>
      ))}
    </div>
  </section>


  {/* FOOTER */}
  <footer className="text-center text-xs text-white/30 py-6 border-t border-white/10">
    ResQ © 2026 — Built for Nigeria.
  </footer>

</main>
  )
}