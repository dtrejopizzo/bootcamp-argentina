"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { ArrowRight, ArrowDown } from "lucide-react"

// ─── Palette ────────────────────────────────────────────────────────────────
const C = {
  bg:     "#f5ede0",
  bgAlt:  "#ede8da",
  ink:    "#1e1a12",
  muted:  "#8a7a68",
  accent: "#c47848",
  sage:   "#4a8c68",
  dark:   "#141008",
} as const

// ─── Data ────────────────────────────────────────────────────────────────────
const PHASES = [
  { week: "Sem 1–2",      title: "Discovery",  dot: "#6dbf8f", desc: "Conocés la plataforma, tu agente personal y aprendés a pensar como emprendedor." },
  { week: "Entre Sem 2–3", title: "Formación",  dot: "#d4a847", desc: "Armás equipo (hasta 4) o confirmás que vas solo. Definís el proyecto y el problema." },
  { week: "Sem 3–10",     title: "Sprint",      dot: "#c47848", desc: "Construís cada semana, reportás progreso, tu comunidad te da feedback y los puntos fluyen." },
  { week: "Sem 10",       title: "Demo Day",    dot: "#c45a5a", desc: "Presentás al mundo lo que construiste. Y si querés, seguís. El proyecto es tuyo." },
]

const AGENTS = [
  { emoji: "🦫", name: "Capibara Turquesa" },
  { emoji: "🐆", name: "Jaguar Dorado" },
  { emoji: "🦩", name: "Flamenco Celeste" },
  { emoji: "🦅", name: "Condor Violeta" },
  { emoji: "🦜", name: "Tucán Esmeralda" },
  { emoji: "🐱", name: "Puma Naranja" },
  { emoji: "🦦", name: "Nutria Rosa" },
  { emoji: "🦚", name: "Pavo Real Índigo" },
]

// ─── Page ────────────────────────────────────────────────────────────────────
export default function LandingPage() {
  const heroRef  = useRef<HTMLDivElement>(null)
  const imgRef   = useRef<HTMLDivElement>(null)
  const [heroOpacity, setHeroOpacity] = useState(1)
  const [scrolled, setScrolled]       = useState(false)
  const [agentIdx, setAgentIdx]       = useState(0)
  const [showAgent, setShowAgent]     = useState(false)

  // Parallax + fade
  useEffect(() => {
    const fn = () => {
      const y = window.scrollY
      setScrolled(y > 40)
      if (heroRef.current) {
        const h   = heroRef.current.offsetHeight
        const pct = Math.min(y / (h * 0.6), 1)
        setHeroOpacity(1 - pct)
        if (imgRef.current) imgRef.current.style.transform = `translateY(${y * 0.35}px)`
      }
    }
    window.addEventListener("scroll", fn, { passive: true })
    return () => window.removeEventListener("scroll", fn)
  }, [])

  // Cycle agents
  useEffect(() => {
    const t = setTimeout(() => setShowAgent(true), 600)
    const iv = setInterval(() => {
      setShowAgent(false)
      setTimeout(() => { setAgentIdx(i => (i + 1) % AGENTS.length); setShowAgent(true) }, 380)
    }, 3200)
    return () => { clearTimeout(t); clearInterval(iv) }
  }, [])

  const agent = AGENTS[agentIdx]

  return (
    <div style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", background: C.bg, color: C.ink }}>

      {/* ── NAVBAR ───────────────────────────────────────────────────────── */}
      <nav
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-500"
        style={{
          background:    scrolled ? `${C.bg}e8` : "transparent",
          backdropFilter: scrolled ? "blur(14px)" : "none",
          borderBottom:  scrolled ? `1px solid rgba(30,26,18,0.10)` : "none",
        }}
      >
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-sm tracking-wide transition-colors duration-300"
              style={{ color: scrolled ? C.ink : "#fff" }}>
              Bootcamp Argentina
            </span>
            <span className="text-xs px-2.5 py-1 rounded-full border flex items-center gap-1.5 transition-all duration-300"
              style={scrolled
                ? { color: C.sage, borderColor: "#b8dcc8", background: "#edf7f1" }
                : { color: "rgba(180,255,210,0.9)", borderColor: "rgba(140,220,170,0.3)", background: "rgba(80,190,130,0.1)" }
              }>
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                  style={{ background: scrolled ? C.sage : "rgba(120,230,170,0.9)" }} />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5"
                  style={{ background: scrolled ? C.sage : "rgba(120,230,170,1)" }} />
              </span>
              Cohorte 1
            </span>
          </div>
          <div className="flex items-center gap-6">
            {[["Rankings", "/leaderboard"], ["Comunidad", "/community"]].map(([label, href]) => (
              <Link key={label} href={href}
                className="text-sm transition-colors duration-300 hidden sm:block"
                style={{ color: scrolled ? C.muted : "rgba(255,255,255,0.65)" }}>
                {label}
              </Link>
            ))}
            <Link href="/login"
              className="text-sm font-semibold px-4 py-2 rounded-md transition-all duration-200 hover:opacity-90 hover:-translate-y-px"
              style={scrolled ? { background: C.ink, color: "#fff" } : { background: "#fff", color: C.ink }}>
              Ingresar →
            </Link>
          </div>
        </div>
      </nav>

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section ref={heroRef} className="relative h-screen min-h-[600px] flex flex-col overflow-hidden">
        <div ref={imgRef}
          className="absolute bg-cover bg-center bg-no-repeat will-change-transform"
          style={{
            backgroundImage: "url('/images/hero-quest-background.png')",
            opacity: heroOpacity,
            top: "-10%", bottom: "-10%", left: 0, right: 0,
          }}
        />
        <div className="absolute inset-0 pointer-events-none" style={{ opacity: heroOpacity }}>
          <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.1) 50%, rgba(0,0,0,0.7) 100%)" }} />
          <div className="grain-overlay" />
        </div>
        {/* Fade hero bottom into page cream */}
        <div className="absolute bottom-0 left-0 right-0 pointer-events-none"
          style={{ height: 200, background: `linear-gradient(to bottom, transparent, ${C.bg})` }} />

        <div className="relative z-10 flex flex-col h-full max-w-6xl mx-auto px-6 pt-32 pb-16">
          <div className="fade-up">
            <span className="text-xs font-mono tracking-[0.22em] uppercase"
              style={{ color: "rgba(160,235,195,0.95)" }}>
              Argentina 4.0 — v0.1
            </span>
          </div>
          <div className="mt-6 flex-1 flex flex-col justify-center max-w-3xl">
            <h1 className="font-serif-display text-white leading-[1.04] hero-shadow fade-up fade-up-delay-1"
              style={{ fontSize: "clamp(3rem, 8vw, 6rem)", fontWeight: 700 }}>
              Construí algo<br />
              <span style={{ color: "rgba(205,248,218,1)" }}>que la gente necesite.</span>
            </h1>
            <p className="mt-8 leading-relaxed max-w-xl fade-up fade-up-delay-2"
              style={{ fontSize: "clamp(1rem, 2vw, 1.15rem)", color: "rgba(255,255,255,0.75)" }}>
              10 semanas para encontrar un problema real, armar un equipo y lanzar una solución.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4 fade-up fade-up-delay-3">
              <Link href="/login"
                className="inline-flex items-center gap-2 font-semibold text-sm px-6 py-3.5 rounded-md transition-all duration-200 hover:opacity-90 hover:-translate-y-px"
                style={{ background: "#fff", color: C.ink }}>
                Unirme al bootcamp <ArrowRight size={15} />
              </Link>
              <Link href="/leaderboard"
                className="inline-flex items-center gap-2 text-sm px-6 py-3.5 rounded-md border transition-all duration-200 hover:bg-white/10"
                style={{ color: "rgba(255,255,255,0.82)", borderColor: "rgba(255,255,255,0.28)" }}>
                Ver rankings
              </Link>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2 text-xs fade-up fade-up-delay-3"
            style={{ color: "rgba(255,255,255,0.28)" }}>
            <ArrowDown size={13} className="animate-bounce" />
            <span>Descubrí el camino</span>
          </div>
        </div>
      </section>

      {/* ── QUÉ ES + STATS ───────────────────────────────────────────────── */}
      <section style={{ background: C.bgAlt, padding: "4rem 0 5rem" }}>
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-24 items-center">
            {/* Descripción */}
            <div>
              <p className="text-xs font-mono tracking-[0.2em] uppercase mb-4" style={{ color: C.muted }}>Qué es esto</p>
              <p className="text-lg leading-relaxed" style={{ color: C.ink }}>
                Un programa de 10 semanas donde aprendés a identificar problemas y construís productos reales.
                Sin teorías. Sin excusas. Empieza como un juego, parece una competencia y termina con una solución
                que podría —o no— convertirse en algo más grande.
              </p>
            </div>
            {/* Números */}
            <div className="flex gap-16 md:justify-end">
              {[
                { value: "47", label: "Pioneers activos" },
                { value: "#1", label: "Cohorte en curso" },
              ].map((s, i) => (
                <div key={i}>
                  <div className="font-serif-display font-bold" style={{ fontSize: "3.5rem", lineHeight: 1, color: C.ink }}>{s.value}</div>
                  <div className="text-sm mt-2" style={{ color: C.muted }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── EL CAMINO ────────────────────────────────────────────────────── */}
      <section style={{ background: C.bg, padding: "6rem 0" }}>
        <div className="max-w-6xl mx-auto px-6">
          <div className="mb-14">
            <p className="text-xs font-mono tracking-[0.2em] uppercase mb-4" style={{ color: C.muted }}>El proceso</p>
            <h2 className="font-serif-display" style={{ fontSize: "clamp(2.2rem, 5vw, 3.8rem)", fontWeight: 700, lineHeight: 1.08, color: C.ink }}>
              10 semanas.<br />
              <span style={{ color: C.muted }}>Un camino claro.</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {PHASES.map((p, i) => (
              <div key={i} className="rounded-2xl p-6 relative overflow-hidden group transition-all duration-200"
                style={{ background: C.bgAlt, boxShadow: `4px 4px 0 ${C.ink}12` }}
              >
                <div className="w-2.5 h-2.5 rounded-full mb-6" style={{ background: p.dot }} />
                <div className="absolute top-3 right-4 font-serif-display font-bold select-none"
                  style={{ fontSize: "5rem", color: `${C.ink}06`, lineHeight: 1 }}>{i + 1}</div>
                <div className="text-xs font-mono mb-2 tracking-[0.16em]" style={{ color: C.muted }}>{p.week.toUpperCase()}</div>
                <h3 className="font-semibold text-lg mb-3" style={{ color: C.ink }}>{p.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: C.muted }}>{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── QUOTE ────────────────────────────────────────────────────────── */}
      <section style={{ background: C.bgAlt, padding: "6rem 0" }}>
        <div className="max-w-3xl mx-auto px-6 text-center">
          <p className="font-serif-display" style={{ fontSize: "clamp(1.6rem, 3.5vw, 2.6rem)", fontWeight: 600, lineHeight: 1.3, color: C.ink }}>
            "Aprendé a definir problemas reales<br />y crear soluciones que la gente quiera."
          </p>
          <p className="text-sm mt-5" style={{ color: C.muted }}>Bootcamp es tu comunidad</p>
        </div>
      </section>

      {/* ── AGENTE PERSONAL ──────────────────────────────────────────────── */}
      <section style={{ background: C.bg, padding: "6rem 0" }}>
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <p className="text-xs font-mono tracking-[0.2em] uppercase mb-4" style={{ color: C.muted }}>Tu agente personal</p>
              <h2 className="font-serif-display mb-6"
                style={{ fontSize: "clamp(2rem, 4vw, 3rem)", fontWeight: 700, lineHeight: 1.1, color: C.ink }}>
                Tu guía en el<br />camino emprendedor.
              </h2>
              <p className="text-base leading-relaxed mb-6" style={{ color: C.muted }}>
                Al registrarte, el sistema te asigna un agente único —
                <strong style={{ color: C.ink }}> Capibara Turquesa, Jaguar Dorado, Cóndor Violeta</strong>.
                Es tu guía durante todo el bootcamp, te ayuda a no olvidar tareas y a aprender sobre cómo es emprender.
              </p>
              <ul className="space-y-3">
                {[
                  "Te manda el foco de la semana cada lunes",
                  "Te avisa cuando se acerca el deadline del reporte",
                  "Te ayuda a pensar en tu proyecto, no solo a hacer tareas",
                  "Le reporta al admin tu estado sin que vos hagas nada",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm" style={{ color: C.muted }}>
                    <span className="w-1.5 h-1.5 rounded-full mt-2 shrink-0" style={{ background: C.sage }} />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Chat preview */}
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-4 rounded-2xl"
                style={{ background: C.bgAlt, border: `1px solid ${C.ink}12`, boxShadow: `3px 3px 0 ${C.ink}0e` }}>
                <div className="w-11 h-11 rounded-full flex items-center justify-center text-2xl shrink-0"
                  style={{ background: "#fff", border: `1px solid ${C.ink}18` }}>
                  <span className="transition-all duration-300" style={{ opacity: showAgent ? 1 : 0 }}>
                    {agent.emoji}
                  </span>
                </div>
                <div>
                  <div className="font-semibold text-sm transition-all duration-300"
                    style={{ color: C.sage, opacity: showAgent ? 1 : 0 }}>{agent.name}</div>
                  <div className="text-xs flex items-center gap-1.5" style={{ color: C.muted }}>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Tu agente personal · siempre online
                  </div>
                </div>
              </div>
              {[
                { text: <>¡Buen lunes, Pioneer! 🦫 Arrancamos Sprint 2. Esta semana el foco es <strong style={{ color: C.sage }}>validación con usuarios reales</strong>. ¿Pudiste avanzar con el prototipo?</>, mine: false },
                { text: "Sí, tengo algo funcionando. Pero no sé cómo llegar a usuarios.", mine: true },
                { text: <>Para llegar a usuarios iniciales pensá en grupos de WhatsApp, comunidades de Discord, tu red. <strong style={{ color: C.sage }}>Con 3–5 conversaciones reales ya tenés oro puro.</strong> ¿Armamos un guión de entrevista? 🦫</>, mine: false },
              ].map((m, i) => (
                <div key={i}
                  className={`p-4 rounded-2xl text-sm leading-relaxed ${m.mine ? "ml-8 rounded-tr-sm" : "rounded-tl-sm"}`}
                  style={{
                    background:   m.mine ? "#fff" : C.bgAlt,
                    border:       `1px solid ${C.ink}12`,
                    color:        m.mine ? C.muted : C.ink,
                    boxShadow:    `2px 2px 0 ${C.ink}08`,
                  }}>
                  {m.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── EQUIPOS & PUNTOS ─────────────────────────────────────────────── */}
      <section style={{ background: C.bgAlt, padding: "6rem 0" }}>
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
            <div className="space-y-3">
              {[
                { title: "Solo Founder", badge: "×1.4 pts", desc: "Multiplicador automático. Hacés todo vos solo — el sistema lo reconoce y te compensa.", bg: "#edf7f1" },
                { title: "Equipo (2–4)",  badge: "Sinergia",  desc: "Los puntos de equipo se suman al score individual. El equipo potencia a las personas.", bg: "#fdf8ec" },
              ].map((c, i) => (
                <div key={i} className="rounded-2xl p-5"
                  style={{ background: c.bg, border: `1px solid ${C.ink}10`, boxShadow: `4px 4px 0 ${C.ink}10` }}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-sm" style={{ color: C.ink }}>{c.title}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full"
                      style={{ background: `${C.ink}10`, color: C.muted }}>{c.badge}</span>
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: C.muted }}>{c.desc}</p>
                </div>
              ))}
              <div className="rounded-2xl p-5"
                style={{ background: "#fff", border: `1px solid ${C.ink}10`, boxShadow: `4px 4px 0 ${C.ink}10` }}>
                <div className="text-xs font-mono tracking-widest mb-3" style={{ color: `${C.ink}40` }}>PUNTOS — ACCIONES CLAVE</div>
                <div className="space-y-2">
                  {[
                    ["Entregar reporte semanal", "+60"],
                    ["Entrega anticipada (antes del jueves)", "+30"],
                    ["Completar los 10 votos", "+40"],
                    ["Asistir a clase en vivo", "+25"],
                  ].map(([label, pts]) => (
                    <div key={label} className="flex items-center justify-between py-1.5"
                      style={{ borderBottom: `1px solid ${C.ink}08` }}>
                      <span className="text-xs" style={{ color: C.muted }}>{label}</span>
                      <span className="text-xs font-mono font-bold" style={{ color: C.sage }}>{pts}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <p className="text-xs font-mono tracking-[0.2em] uppercase mb-4" style={{ color: C.muted }}>La competencia</p>
              <h2 className="font-serif-display mb-6"
                style={{ fontSize: "clamp(2rem, 4vw, 3rem)", fontWeight: 700, lineHeight: 1.1, color: C.ink }}>
                Solo o en equipo,<br />las reglas son justas.
              </h2>
              <p className="text-base leading-relaxed mb-4" style={{ color: C.muted }}>
                Los puntos son el reflejo de tu progreso real. No hay atajos.
                Cada reporte entregado, cada voto dado, cada clase vista — suma.
              </p>
              <p className="text-sm leading-relaxed" style={{ color: `${C.muted}aa` }}>
                Al final del bootcamp, los reconocimientos no son solo para "el primero".
                Hay categorías para el más consistente, el que más creció
                y el proyecto con mayor impacto.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── POST-BOOTCAMP + CTA + FOOTER — una sola imagen de fondo ──────── */}
      <div style={{ position: "relative", overflow: "hidden" }}>
        {/* Shared mountain background */}
        <div style={{
          position: "absolute", inset: 0,
          backgroundImage: "url('/images/hero-quest-background.png')",
          backgroundSize: "cover",
          backgroundPosition: "center 35%",
        }} />
        <div style={{ position: "absolute", inset: 0, background: "rgba(6, 10, 8, 0.82)" }} />
        <div className="grain-overlay" style={{ opacity: 0.18 }} />

        <section style={{ position: "relative", zIndex: 1, padding: "6rem 0 5rem" }}>
          <div className="max-w-6xl mx-auto px-6">
            {/* Post-bootcamp */}
            <div className="text-center mb-20">
              <p className="text-xs font-mono tracking-[0.2em] uppercase mb-4" style={{ color: "rgba(200,210,190,0.5)" }}>Post-bootcamp</p>
              <h2 className="font-serif-display mb-4 mx-auto"
                style={{ fontSize: "clamp(1.8rem, 4vw, 2.8rem)", fontWeight: 700, color: "#f0e8d4", maxWidth: 560, lineHeight: 1.15 }}>
                El bootcamp termina.<br />El proyecto, no.
              </h2>
              <p className="text-base max-w-xl mx-auto leading-relaxed" style={{ color: "rgba(200,190,170,0.7)" }}>
                Cuando querés seguir, tu proyecto pasa al leaderboard comunitario.
                Si decidís cerrarlo, queda archivado y público para que otros aprendan
                de tu proceso — éxitos y fracasos.
              </p>
            </div>

            {/* CTA */}
            <div className="text-center" style={{ borderTop: "1px solid rgba(255,255,255,0.07)", paddingTop: "5rem" }}>
              <h2 className="font-serif-display mb-10 mx-auto"
                style={{ fontSize: "clamp(2.5rem, 6vw, 5rem)", fontWeight: 700, lineHeight: 1.04, color: "#f5ede0" }}>
                ¿Listo para<br />el primer paso?
              </h2>
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <Link href="/login"
                  className="inline-flex items-center gap-2 font-semibold text-base px-8 py-4 rounded-md transition-all duration-200 hover:opacity-92 hover:-translate-y-px"
                  style={{ background: C.bg, color: C.ink }}>
                  Ingresar al bootcamp <ArrowRight size={17} />
                </Link>
                <Link href="/community"
                  className="inline-flex items-center gap-2 text-base px-8 py-4 rounded-md border transition-all duration-200"
                  style={{ color: "rgba(220,210,195,0.75)", borderColor: "rgba(255,255,255,0.15)" }}>
                  Ver proyectos de la comunidad
                </Link>
              </div>
            </div>
          </div>
        </section>

        <footer style={{ position: "relative", zIndex: 1 }}>
          <div className="max-w-6xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3"
            style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
            <div className="text-xs" style={{ color: "rgba(200,190,170,0.35)" }}>
              Bootcamp Argentina © 2026 — Argentina 4.0 Initiative
            </div>
            <div className="flex gap-6 text-xs" style={{ color: "rgba(200,190,170,0.35)" }}>
              {[["Rankings", "/leaderboard"], ["Comunidad", "/community"], ["Ingresar", "/login"]].map(([label, href]) => (
                <Link key={label} href={href} className="hover:text-stone-400 transition-colors">{label}</Link>
              ))}
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
