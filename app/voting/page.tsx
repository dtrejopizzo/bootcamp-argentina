"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight, CheckCircle, ExternalLink, Star, Trophy } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { POINTS } from "@/lib/auth"
import type { DBBootcampEdition, DBWeeklyUpdate, DBProject } from "@/lib/supabase/types"

type DBVotingSessionExt = {
  id: string
  user_id: string
  edition_id: string
  sprint_week: number
  assigned_update_ids: string[]
  completed_update_ids: string[]
  is_completed: boolean
}

type EnrichedUpdate = DBWeeklyUpdate & { project: Pick<DBProject, "name" | "project_url"> | null }

function StarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0)
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(s => (
        <button key={s} onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover(0)} onClick={() => onChange(s)}
                className="p-1 transition-transform hover:scale-110">
          <Star className={`h-7 w-7 ${s <= (hover || value) ? "text-yellow-400 fill-yellow-400" : "text-zinc-300"}`} />
        </button>
      ))}
    </div>
  )
}

export default function VotingPage() {
  const router = useRouter()
  const [edition, setEdition] = useState<DBBootcampEdition | null>(null)
  const [session, setSession] = useState<DBVotingSessionExt | null>(null)
  const [updates, setUpdates] = useState<EnrichedUpdate[]>([])
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState("")
  const [currentIndex, setCurrentIndex] = useState(0)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState("")
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const db = createClient()
    let cancelled = false

    async function load() {
      const { data: { user: authUser } } = await db.auth.getUser()
      if (!authUser) { router.push("/login"); return }
      const { data: profile } = await db.from("users").select("role").eq("id", authUser.id).single()
      if (profile?.role === "admin") { router.push("/admin"); return }

      const { data: ed } = await db.from("bootcamp_editions").select("*").eq("status", "active").maybeSingle()
      if (cancelled) return
      setEdition(ed ?? null)
      if (!ed) { setBusy(false); return }
      if (ed.phase !== "sprint_voting") { setBusy(false); return }

      const sprintWeek = ed.current_sprint_week
      const { createVotingSession } = await import("@/app/actions/gamification")
      const sessionResult = await createVotingSession(authUser.id, ed.id, sprintWeek)
      if (sessionResult.error || !sessionResult.data) {
        if (!cancelled) { setError(sessionResult.error ?? "No se pudo iniciar la sesión de voto"); setBusy(false) }
        return
      }
      const sess = sessionResult.data as DBVotingSessionExt
      if (cancelled) return
      setSession(sess)

      // Load assigned updates
      if (sess.assigned_update_ids.length > 0) {
        const { data: ups } = await db.from("weekly_updates").select("*").in("id", sess.assigned_update_ids)
        const projectIds = [...new Set((ups ?? []).map(u => u.project_id))]
        const { data: projs } = await db.from("projects").select("id, name, project_url").in("id", projectIds)
        const byId = new Map((projs ?? []).map(p => [p.id, p]))
        const enriched: EnrichedUpdate[] = (ups ?? []).map(u => ({
          ...u,
          project: byId.get(u.project_id) ?? null,
        }))
        // Show pending first, then completed
        enriched.sort((a, b) => {
          const aDone = sess.completed_update_ids.includes(a.id) ? 1 : 0
          const bDone = sess.completed_update_ids.includes(b.id) ? 1 : 0
          return aDone - bDone
        })
        if (!cancelled) {
          setUpdates(enriched)
          // Skip to first non-completed
          const firstPending = enriched.findIndex(u => !sess.completed_update_ids.includes(u.id))
          setCurrentIndex(firstPending === -1 ? enriched.length : firstPending)
        }
      }
      setBusy(false)
    }
    load()
    return () => { cancelled = true }
  }, [router])

  const handleVote = async () => {
    if (!session || rating === 0) return
    const current = updates[currentIndex]
    if (!current) return
    setSubmitting(true)
    const { submitVote } = await import("@/app/actions/gamification")
    const result = await submitVote({
      voterId: session.user_id,
      updateId: current.id,
      rating,
      comment: comment || undefined,
      sessionId: session.id,
      allAssignedIds: session.assigned_update_ids,
      completedIds: session.completed_update_ids,
    })
    setSubmitting(false)
    if (result.error) { alert(result.error); return }
    // Update session locally
    setSession(s => s ? { ...s, completed_update_ids: [...s.completed_update_ids, current.id] } : s)
    setRating(0)
    setComment("")
    setCurrentIndex(i => i + 1)
  }

  if (busy) {
    return <div className="min-h-screen flex items-center justify-center text-zinc-400 text-sm font-mono animate-pulse">Cargando votación...</div>
  }

  if (!edition) {
    return (
      <div className="min-h-screen text-zinc-900 font-mono">
        <div className="container mx-auto px-4 py-20 text-center max-w-lg">
          <Trophy className="h-12 w-12 text-zinc-300 mx-auto mb-4" />
          <h2 className="font-bold text-xl mb-2">No hay cohorte activa</h2>
          <Link href="/dashboard">
            <button className="text-xs font-bold px-4 py-2"
                    style={{ border: "1.5px solid #1a1a1a", background: "#FCB832", boxShadow: "2px 2px 0 #1a1a1a" }}>Volver al dashboard</button>
          </Link>
        </div>
      </div>
    )
  }

  if (edition.phase !== "sprint_voting") {
    return (
      <div className="min-h-screen text-zinc-900 font-mono">
        <header className="border-b-2 border-zinc-900 bg-[#FEF6E4] sticky top-0 z-50">
          <div className="container mx-auto px-4 py-2.5 flex items-center gap-3">
            <Link href="/dashboard">
              <button className="p-1.5" style={{ border: "1.5px solid #1a1a1a" }}><ArrowLeft className="h-4 w-4" /></button>
            </Link>
            <span className="font-bold text-sm">VOTACIÓN — Sprint {edition.current_sprint_week}</span>
          </div>
        </header>
        <div className="container mx-auto px-4 py-20 text-center max-w-lg">
          <Trophy className="h-12 w-12 text-zinc-300 mx-auto mb-4" />
          <h2 className="font-bold text-xl mb-2">La votación no está abierta</h2>
          <p className="text-zinc-500 text-sm mb-6">
            La fase de votación abre cuando el admin la activa, una vez que todos enviaron su reporte.
          </p>
          <Link href="/dashboard">
            <button className="text-xs font-bold px-4 py-2"
                    style={{ border: "1.5px solid #1a1a1a", background: "#FCB832", boxShadow: "2px 2px 0 #1a1a1a" }}>Volver al dashboard</button>
          </Link>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center font-mono p-6">
        <div className="text-center max-w-md">
          <p className="text-red-600 text-sm mb-4">⚠ {error}</p>
          <Link href="/dashboard"><button className="text-xs font-bold px-4 py-2"
                style={{ border: "1.5px solid #1a1a1a", background: "#FCB832", boxShadow: "2px 2px 0 #1a1a1a" }}>Volver</button></Link>
        </div>
      </div>
    )
  }

  if (updates.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center font-mono p-6">
        <div className="text-center max-w-md">
          <p className="text-zinc-500 text-sm mb-4">No hay reportes disponibles para votar esta semana. Esperá a que más gente entregue.</p>
          <Link href="/dashboard"><button className="text-xs font-bold px-4 py-2"
                style={{ border: "1.5px solid #1a1a1a", background: "#FCB832", boxShadow: "2px 2px 0 #1a1a1a" }}>Volver</button></Link>
        </div>
      </div>
    )
  }

  const completedCount = session?.completed_update_ids.length ?? 0
  const total = updates.length
  const isComplete = completedCount >= total || currentIndex >= total
  const current = updates[currentIndex]
  const progress = total > 0 ? (completedCount / total) * 100 : 0

  if (isComplete) {
    return (
      <div className="min-h-screen text-zinc-900 font-mono">
        <div className="container mx-auto px-4 py-20 text-center max-w-lg">
          <CheckCircle className="h-16 w-16 text-emerald-500 mx-auto mb-6" />
          <h2 className="font-bold text-2xl mb-3">¡Votación completada!</h2>
          <p className="text-zinc-500 text-sm mb-2">Revisaste {completedCount} reporte{completedCount !== 1 ? "s" : ""} de tus compañeros.</p>
          <p className="font-bold mb-6 text-emerald-700">+{POINTS.VOTES_COMPLETED} puntos acreditados</p>
          <Link href="/dashboard"><button className="text-xs font-bold px-4 py-2"
                style={{ border: "1.5px solid #1a1a1a", background: "#FCB832", boxShadow: "2px 2px 0 #1a1a1a" }}>Volver al dashboard</button></Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen text-zinc-900 font-mono">
      <header className="border-b-2 border-zinc-900 bg-[#FEF6E4] sticky top-0 z-50">
        <div className="container mx-auto px-4 py-2.5 flex items-center gap-3">
          <Link href="/dashboard">
            <button className="p-1.5" style={{ border: "1.5px solid #1a1a1a" }}><ArrowLeft className="h-4 w-4" /></button>
          </Link>
          <span className="font-bold text-sm">VOTACIÓN — Sprint {edition.current_sprint_week}</span>
          <span className="text-xs font-bold ml-auto px-2 py-0.5"
                style={{ border: "1.5px solid #1a1a1a", background: "#fff" }}>{completedCount}/{total} revisados</span>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6 max-w-2xl">
        <div className="mb-6">
          <div className="flex justify-between text-xs text-zinc-500 mb-2">
            <span>Progreso</span><span>{Math.round(progress)}%</span>
          </div>
          <div className="h-2 bg-zinc-200" style={{ border: "1px solid #1a1a1a20" }}>
            <div className="h-full bg-emerald-500" style={{ width: `${progress}%` }} />
          </div>
          <div className="text-zinc-400 text-xs mt-1.5 text-right">
            Completar los {total} votos → +{POINTS.VOTES_COMPLETED} pts bonus
          </div>
        </div>

        {current && (
          <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
            <div className="p-4" style={{ borderBottom: "1.5px solid #1a1a1a" }}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-zinc-400 text-xs mb-1">REPORTE #{currentIndex + 1} — SPRINT {current.sprint_week}{current.is_early_submission && <span className="ml-2 text-emerald-600">⚡ Early</span>}</div>
                  {current.project && (
                    <div className="flex items-center gap-2">
                      <h2 className="font-bold text-lg">{current.project.name}</h2>
                      {current.project.project_url && (
                        <a href={current.project.project_url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3.5 w-3.5 text-zinc-400 hover:text-zinc-700" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
                <div className="text-right text-xs text-zinc-400">
                  {new Date(current.submitted_at).toLocaleDateString("es-AR")}
                </div>
              </div>
            </div>
            <div className="p-4 space-y-4">
              <div className="p-3" style={{ border: "1.5px solid #1a1a1a20", background: "#fafafa" }}>
                <div className="text-zinc-500 text-xs font-bold tracking-wider mb-1">¿QUÉ ESTÁN CONSTRUYENDO?</div>
                <p className="text-zinc-800 text-sm">{current.building}</p>
              </div>
              {current.accomplished.length > 0 && (
                <div>
                  <div className="text-zinc-500 text-xs font-bold tracking-wider mb-2">✅ LO QUE LOGRARON</div>
                  <ul className="space-y-1">
                    {current.accomplished.map((a, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-zinc-700">
                        <span className="text-zinc-400 shrink-0 mt-0.5">→</span><span>{a}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {current.next_goals.length > 0 && (
                <div>
                  <div className="text-zinc-500 text-xs font-bold tracking-wider mb-2">🎯 PRÓXIMOS OBJETIVOS</div>
                  <ul className="space-y-1">
                    {current.next_goals.map((g, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-zinc-700">
                        <span className="text-zinc-400 shrink-0 mt-0.5">→</span><span>{g}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {current.feedback && (
                <div className="p-3" style={{ border: "1.5px solid #1a1a1a20" }}>
                  <div className="text-zinc-500 text-xs font-bold tracking-wider mb-1">💡 APRENDIZAJE</div>
                  <p className="text-zinc-700 text-xs">{current.feedback}</p>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-6 p-5" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <div className="text-zinc-700 text-sm font-semibold mb-4">¿Qué tan valioso te resultó este reporte?</div>
          <div className="flex items-center gap-4 mb-4">
            <StarRating value={rating} onChange={setRating} />
            {rating > 0 && <span className="text-zinc-500 text-xs">{["", "Meh 😐", "Básico 🙂", "Bueno 👍", "Muy bueno ⭐", "Excelente 🔥"][rating]}</span>}
          </div>
          <textarea value={comment} onChange={e => setComment(e.target.value)} rows={2}
                    className="w-full text-xs px-3 py-2 font-mono resize-none mb-4"
                    style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }}
                    placeholder="Comentario constructivo (opcional) — +15 pts para el autor si das 5 estrellas" />
          <div className="flex items-center justify-between">
            <div className="text-zinc-400 text-xs">+{POINTS.VOTE_CAST} pts por este voto</div>
            <button onClick={handleVote} disabled={rating === 0 || submitting}
                    className="text-xs font-bold px-4 py-2 flex items-center gap-1.5 disabled:opacity-40"
                    style={{ border: "1.5px solid #1a1a1a", background: "#FCB832", boxShadow: "2px 2px 0 #1a1a1a" }}>
              {submitting ? "ENVIANDO..." : currentIndex < total - 1 ? <>Votar y seguir <ArrowRight className="h-3 w-3" /></> : <>Finalizar votación ✓</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
