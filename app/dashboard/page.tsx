"use client"

import React, { useState, useEffect } from "react"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Trophy, Upload, Clock, Rocket, TrendingUp,
  CheckCircle, AlertCircle, ExternalLink, Video, X,
  ChevronRight,
} from "lucide-react"
import { getLevel, getLevelProgress, POINTS, LEVELS } from "@/lib/auth"
import type { DBBootcampEdition, DBClass } from "@/lib/supabase/types"
import { createClient } from "@/lib/supabase/client"
import { AppNavBar } from "@/components/AppNavBar"
import { useRouter } from "next/navigation"
import Link from "next/link"

import { AgentPreview } from "@/components/dashboard/AgentPreview"
import { FloatingAgentChat } from "@/components/dashboard/FloatingAgentChat"
import { EquipoTab } from "@/components/dashboard/EquipoTab"
import { ComunidadDashTab } from "@/components/dashboard/ComunidadDashTab"
import { ChatsTab } from "@/components/dashboard/ChatsTab"

// ── Phase labels ─────────────────────────────────────────────────────────────
const PHASES_MAP: Record<string, string> = {
  discovery_1: "Discovery — Sem 1",
  discovery_2: "Discovery — Sem 2",
  formation: "Formacion de Equipos",
  sprint_report: "Sprint — Reporte",
  sprint_voting: "Sprint — Votacion",
  sprint_results: "Sprint — Resultados",
  demo_day: "Demo Day",
  completed: "Finalizado",
}

const P = {
  yellow: "#FCB832",
  pink:   "#F72585",
  blue:   "#4CC9F0",
  teal:   "#06D6A0",
  purple: "#B388FF",
  ink:    "#1a1a1a",
  cream:  "#FEF6E4",
}

// User shape used throughout the dashboard (mapped from DB row)
type DashUser = {
  id: string
  name: string
  email: string
  score: number
  streak: number
  level: string
  loginStreak: number
  isSoloFounder: boolean
  teamId?: string
  projectId?: string
}

// ── Score Card ──────────────────────────────────────────────────────────────
function ScoreCard({ user, edition }: { user: DashUser; edition: DBBootcampEdition | null }) {
  const progress = getLevelProgress(user.score)
  const currentLevelIdx = LEVELS.findIndex(l => l.name === getLevel(user.score))
  const nextLevel = LEVELS[currentLevelIdx + 1]
  const currentWeek = edition?.current_week ?? 0
  const currentSprintWeek = edition?.current_sprint_week ?? 0

  return (
    <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
      <div className="p-4" style={{ borderBottom: "2px solid #1a1a1a", background: P.yellow }}>
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs font-bold text-zinc-700 tracking-widest mb-0.5">TU SCORE</div>
            <div className="text-4xl font-bold text-zinc-900">{user.score.toLocaleString()}</div>
            <span className="text-xs font-bold px-2 py-0.5 mt-1 inline-block"
                  style={{ border: "1.5px solid #1a1a1a", background: "#fff" }}>
              {getLevel(user.score)}
            </span>
          </div>
          <div className="text-right">
            <div className="text-xs text-zinc-700 mb-0.5 font-bold">SEMANA</div>
            <div className="text-2xl font-bold text-zinc-900">{currentWeek}<span className="text-sm">/10</span></div>
            <div className="text-xs text-zinc-600">Sprint {currentSprintWeek}</div>
          </div>
        </div>
      </div>
      <div className="p-4">
        {nextLevel && (
          <div className="mb-4">
            <div className="flex justify-between text-xs text-zinc-500 mb-1">
              <span>Progreso a {nextLevel.name}</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="retro-progress h-2" />
          </div>
        )}
        <div className="grid grid-cols-3 gap-3">
          {[
            { val: user.loginStreak, label: "días activo" },
            { val: user.isSoloFounder ? "x1.4" : "equipo", label: user.isSoloFounder ? "multiplicador" : "modo" },
            { val: user.streak, label: "reportes" },
          ].map((s, i) => (
            <div key={i} className="text-center p-2"
                 style={{ border: "1.5px solid #1a1a1a20", background: "#fafafa" }}>
              <div className="text-zinc-900 font-bold text-lg">{s.val}</div>
              <div className="text-zinc-500 text-xs">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Leaderboard Preview ─────────────────────────────────────────────────────
function LeaderboardPreview({ dbStudents }: { dbStudents: { id: string; name: string; score: number; team_id: string | null }[] }) {
  const users = [...dbStudents].sort((a, b) => b.score - a.score).slice(0, 3)
  const medals = ["🥇", "🥈", "🥉"]
  return (
    <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
      <div className="flex items-center justify-between p-3"
           style={{ borderBottom: "1.5px solid #1a1a1a", background: P.pink + "20" }}>
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4" style={{ color: P.pink }} />
          <span className="font-bold text-zinc-900 text-sm">TOP 3 RANKING</span>
        </div>
        <Link href="/leaderboard">
          <button className="text-xs font-bold px-2 py-1" style={{ border: "1.5px solid #1a1a1a" }}>
            Ver ranking →
          </button>
        </Link>
      </div>
      <div className="p-3 space-y-1.5">
        {users.length === 0 && (
          <p className="text-zinc-400 text-xs p-2 text-center">Aún no hay puntajes que mostrar</p>
        )}
        {users.map((u, i) => (
          <div key={u.id} className="flex items-center gap-2 p-2"
               style={{ border: "1.5px solid #1a1a1a15", background: i === 0 ? P.yellow + "30" : "#fafafa" }}>
            <span className="text-base w-6 text-center shrink-0">{medals[i]}</span>
            <div className="flex-1 min-w-0">
              <div className="text-zinc-900 text-xs font-semibold truncate">{u.name}</div>
              <div className="text-zinc-400 text-xs">{u.team_id ? "equipo" : "solo"}</div>
            </div>
            <span className="text-zinc-900 text-xs font-bold shrink-0">{u.score.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Points Guide ────────────────────────────────────────────────────────────
function PointsGuide({ user }: { user: DashUser }) {
  return (
    <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
      <div className="flex items-center gap-2 p-3"
           style={{ borderBottom: "1.5px solid #1a1a1a", background: P.teal + "20" }}>
        <TrendingUp className="h-4 w-4" style={{ color: P.teal }} />
        <span className="font-bold text-zinc-900 text-sm">CÓMO SUMAR PUNTOS</span>
      </div>
      <div className="p-2.5 grid grid-cols-2 gap-1">
        {[
          { label: "Reporte semanal", pts: POINTS.WEEKLY_REPORT },
          { label: "Entrega anticipada", pts: POINTS.EARLY_SUBMISSION },
          { label: "Con URL del proyecto", pts: POINTS.REPORT_WITH_URL },
          { label: "10 votos completados", pts: POINTS.VOTES_COMPLETED },
          { label: "Cada voto enviado", pts: POINTS.VOTE_CAST },
          { label: "Check-in con agente", pts: POINTS.AGENT_CHECKIN },
          { label: "Clase en vivo", pts: POINTS.CLASS_LIVE },
          { label: "Ver grabación", pts: POINTS.CLASS_RECORDING },
        ].map((item, i) => (
          <div key={i} className="flex items-center justify-between px-2 py-1"
               style={{ border: "1px solid #1a1a1a10", background: "#fafafa" }}>
            <span className="text-zinc-500 text-xs leading-tight">{item.label}</span>
            <span className="text-xs font-bold ml-1 shrink-0" style={{ color: P.teal }}>+{item.pts}</span>
          </div>
        ))}
        {user.isSoloFounder && (
          <div className="col-span-2 px-2 py-1 text-xs" style={{ border: "1px solid #1a1a1a", background: P.yellow + "30" }}>
            ⚡ <strong>Solo Founder:</strong> x1.4 en puntos de proyecto
          </div>
        )}
      </div>
    </div>
  )
}

// ── Update Semanal Tab ──────────────────────────────────────────────────────
const PAGE_SIZE = 5

type DashProject = {
  id: string; name: string; problem_statement: string; solution_idea: string | null
  target_audience: string | null; project_url: string | null; status: string
  weeklyUpdates: { id: string; sprint_week: number; building: string; submitted_at: string; votes_received: number }[]
}

function UpdateSemanalTab({ user, edition }: { user: DashUser; edition: DBBootcampEdition | null }) {
  const canSubmit = edition?.phase === "sprint_report"

  const [project, setProject] = useState<DashProject | null | "loading">("loading")
  const [form, setForm] = useState({ building: "", accomplished: "", nextGoals: "", feedback: "", projectUrl: "" })
  const [submitted, setSubmitted] = useState(false)
  const [viewUpdate, setViewUpdate] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const [showRegister, setShowRegister] = useState(false)
  const [regForm, setRegForm] = useState({ name: "", problem: "", solution: "", audience: "", url: "" })
  const [regLoading, setRegLoading] = useState(false)
  const [regError, setRegError] = useState("")

  useEffect(() => {
    async function loadProject() {
      const supabase = createClient()
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) { setProject(null); return }
      const { data: profile } = await supabase.from("users").select("project_id").eq("id", authUser.id).single()
      if (!profile?.project_id) { setProject(null); return }
      const { data: proj } = await supabase
        .from("projects")
        .select("id, name, problem_statement, solution_idea, target_audience, project_url, status")
        .eq("id", profile.project_id).single()
      if (!proj) { setProject(null); return }
      const { data: updates } = await supabase
        .from("weekly_updates")
        .select("id, sprint_week, building, submitted_at, votes_received")
        .eq("project_id", proj.id).order("sprint_week", { ascending: false })
      setProject({ ...proj, weeklyUpdates: updates ?? [] })
      setForm(f => ({ ...f, projectUrl: proj.project_url ?? "" }))
    }
    loadProject()
  }, [user.id])

  const isLoading = project === "loading"
  const proj = isLoading ? null : project
  const currentSprintWeek = edition?.current_sprint_week ?? 0
  const hasThisWeekUpdate = !!proj && proj.weeklyUpdates.some(u => u.sprint_week === currentSprintWeek)

  const handleSubmit = async () => {
    if (!proj || !form.building) return
    const { submitWeeklyUpdate } = await import("@/app/actions/gamification")
    const dow = new Date().getDay()
    const isEarly = dow >= 1 && dow <= 4
    const result = await submitWeeklyUpdate({
      projectId: proj.id,
      userId: user.id,
      sprintWeek: currentSprintWeek || 1,
      building: form.building,
      accomplished: form.accomplished.split("\n").filter(Boolean),
      nextGoals: form.nextGoals.split("\n").filter(Boolean),
      feedback: form.feedback,
      projectUrl: form.projectUrl,
      isEarlySubmission: isEarly,
      isSoloFounder: user.isSoloFounder,
    })
    if (!result.error) setSubmitted(true)
    else alert(result.error)
  }

  const handleRegisterProject = async () => {
    if (!regForm.name || !regForm.problem) { setRegError("Nombre y problema son obligatorios"); return }
    setRegLoading(true)
    setRegError("")
    try {
      const { createProject } = await import("@/app/actions/gamification")
      const { error } = await createProject({
        userId: user.id,
        name: regForm.name,
        problemStatement: regForm.problem,
        solutionIdea: regForm.solution,
        targetAudience: regForm.audience,
        projectUrl: regForm.url,
      })
      if (error) throw new Error(error)
      window.location.reload()
    } catch (e: unknown) {
      setRegError(e instanceof Error ? e.message : "Error al crear el proyecto")
      setRegLoading(false)
    }
  }

  if (isLoading) {
    return <div className="h-full flex items-center justify-center">
      <div className="text-zinc-400 text-sm font-mono animate-pulse">Cargando proyecto...</div>
    </div>
  }

  if (!proj) {
    return (
      <div className="h-full flex items-center justify-center">
        {showRegister && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.5)" }}>
            <div className="w-full max-w-lg" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "6px 6px 0 #1a1a1a" }}>
              <div className="flex items-center justify-between p-4" style={{ borderBottom: "2px solid #1a1a1a", background: P.teal + "25" }}>
                <span className="font-bold text-zinc-900">REGISTRAR PROYECTO</span>
                <button onClick={() => setShowRegister(false)}><X className="h-4 w-4" /></button>
              </div>
              <div className="p-4 space-y-3 max-h-[70vh] overflow-y-auto">
                <div>
                  <label className="text-xs font-bold tracking-widest text-zinc-600 block mb-1">NOMBRE DEL PROYECTO *</label>
                  <input value={regForm.name} onChange={e => setRegForm(f => ({...f, name: e.target.value}))}
                         placeholder="Ej: EduConnect"
                         className="w-full text-sm px-3 py-2 font-mono"
                         style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }} />
                </div>
                <div>
                  <label className="text-xs font-bold tracking-widest text-zinc-600 block mb-1">PROBLEMA QUE RESOLVÉS *</label>
                  <Textarea value={regForm.problem} onChange={e => setRegForm(f => ({...f, problem: e.target.value}))}
                            placeholder="¿Qué problema existe hoy y para quién?" rows={3}
                            className="w-full text-sm px-3 py-2 font-mono resize-none"
                            style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }} />
                </div>
                <div>
                  <label className="text-xs font-bold tracking-widest text-zinc-600 block mb-1">TU SOLUCIÓN</label>
                  <Textarea value={regForm.solution} onChange={e => setRegForm(f => ({...f, solution: e.target.value}))}
                            placeholder="¿Cómo lo resolvés?" rows={2}
                            className="w-full text-sm px-3 py-2 font-mono resize-none"
                            style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }} />
                </div>
                <div>
                  <label className="text-xs font-bold tracking-widest text-zinc-600 block mb-1">PÚBLICO OBJETIVO</label>
                  <input value={regForm.audience} onChange={e => setRegForm(f => ({...f, audience: e.target.value}))}
                         placeholder="¿Para quién es tu proyecto?"
                         className="w-full text-sm px-3 py-2 font-mono"
                         style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }} />
                </div>
                <div>
                  <label className="text-xs font-bold tracking-widest text-zinc-600 block mb-1">URL DEL PROYECTO (opcional)</label>
                  <input value={regForm.url} onChange={e => setRegForm(f => ({...f, url: e.target.value}))}
                         placeholder="https://..."
                         className="w-full text-sm px-3 py-2 font-mono"
                         style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }} />
                </div>
                {regError && <div className="text-red-600 text-xs p-2" style={{ border: "1.5px solid #ef4444" }}>⚠ {regError}</div>}
              </div>
              <div className="p-4 flex gap-2" style={{ borderTop: "1.5px solid #1a1a1a" }}>
                <button onClick={() => setShowRegister(false)} className="flex-1 py-2 text-xs font-bold"
                        style={{ border: "1.5px solid #1a1a1a", background: "#fff", boxShadow: "2px 2px 0 #1a1a1a" }}>CANCELAR</button>
                <button onClick={handleRegisterProject} disabled={regLoading} className="flex-1 py-2 text-xs font-bold"
                        style={{ border: "1.5px solid #1a1a1a", background: P.teal, boxShadow: "2px 2px 0 #1a1a1a" }}>
                  {regLoading ? "GUARDANDO..." : "REGISTRAR →"}
                </button>
              </div>
            </div>
          </div>
        )}
        <div className="text-center p-8" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <Rocket className="h-10 w-10 text-zinc-300 mx-auto mb-3" />
          <p className="text-zinc-500 text-sm mb-1">Todavía no registraste tu proyecto</p>
          <p className="text-zinc-400 text-xs mb-4">Registrá tu idea para participar en la competencia y subir puntos.</p>
          <button onClick={() => setShowRegister(true)} className="text-xs font-bold px-5 py-2.5"
                  style={{ border: "1.5px solid #1a1a1a", background: P.yellow, boxShadow: "2px 2px 0 #1a1a1a" }}>
            REGISTRAR PROYECTO →
          </button>
        </div>
      </div>
    )
  }

  const allUpdates = [...proj.weeklyUpdates].reverse()
  const totalPages = Math.ceil(allUpdates.length / PAGE_SIZE)
  const pageUpdates = allUpdates.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)
  const detailUpdate = viewUpdate ? proj.weeklyUpdates.find(u => u.id === viewUpdate) : null

  return (
    <div className="h-full grid gap-4 min-h-0" style={{ gridTemplateColumns: "65fr 35fr" }}>
      <div className="flex flex-col min-h-0 overflow-y-auto pr-1">
        <div className="mb-4" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <div className="p-3" style={{ borderBottom: "1.5px solid #1a1a1a", background: P.teal + "25" }}>
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs text-zinc-500 mb-0.5">{user.teamId ? "EQUIPO" : "SOLO FOUNDER"}</div>
                <h2 className="font-bold text-zinc-900 text-base">{proj.name}</h2>
                <p className="text-zinc-500 text-xs mt-0.5">{proj.problem_statement}</p>
              </div>
              {proj.project_url && (
                <a href={proj.project_url} target="_blank" rel="noopener noreferrer">
                  <button className="p-1.5 shrink-0" style={{ border: "1.5px solid #1a1a1a" }}>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                </a>
              )}
            </div>
          </div>
          <div className="p-3">
            <div className="flex items-center gap-2 p-2 mb-3" style={{ border: "1.5px solid #1a1a1a20", background: "#fafafa" }}>
              {hasThisWeekUpdate || submitted ? (
                <><CheckCircle className="h-3.5 w-3.5 shrink-0" style={{ color: P.teal }} /><span className="text-xs" style={{ color: P.teal }}>Reporte Sprint {currentSprintWeek} entregado ✓</span></>
              ) : canSubmit ? (
                <><AlertCircle className="h-3.5 w-3.5 shrink-0 text-yellow-600" /><span className="text-yellow-700 text-xs">Sprint {currentSprintWeek} pendiente — vence el domingo</span></>
              ) : (
                <><Clock className="h-3.5 w-3.5 shrink-0 text-zinc-400" /><span className="text-zinc-400 text-xs">Reportes cerrados — esperá la próxima fase</span></>
              )}
            </div>
            {canSubmit && !hasThisWeekUpdate && !submitted && (
              <div className="space-y-3">
                <div>
                  <label className="text-zinc-600 text-xs mb-1 block font-bold tracking-wider">¿QUÉ ESTÁS CONSTRUYENDO? *</label>
                  <Input value={form.building} onChange={e => setForm({...form, building: e.target.value})} className="retro-input text-xs h-8" placeholder="Estado actual del proyecto" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-zinc-600 text-xs mb-1 block font-bold tracking-wider">¿QUÉ LOGRASTE?</label>
                    <Textarea value={form.accomplished} onChange={e => setForm({...form, accomplished: e.target.value})} className="retro-input text-xs resize-none" rows={3} placeholder="Una por línea" />
                  </div>
                  <div>
                    <label className="text-zinc-600 text-xs mb-1 block font-bold tracking-wider">PRÓXIMOS OBJETIVOS</label>
                    <Textarea value={form.nextGoals} onChange={e => setForm({...form, nextGoals: e.target.value})} className="retro-input text-xs resize-none" rows={3} placeholder="Una por línea" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-zinc-600 text-xs mb-1 block font-bold tracking-wider">URL DEL PROYECTO</label>
                    <Input value={form.projectUrl} onChange={e => setForm({...form, projectUrl: e.target.value})} className="retro-input text-xs h-8" placeholder="https://..." />
                  </div>
                  <div>
                    <label className="text-zinc-600 text-xs mb-1 block font-bold tracking-wider">APRENDIZAJE</label>
                    <Input value={form.feedback} onChange={e => setForm({...form, feedback: e.target.value})} className="retro-input text-xs h-8" placeholder="¿Qué aprendiste?" />
                  </div>
                </div>
                <div className="flex items-center justify-end pt-1">
                  <button onClick={handleSubmit} disabled={!form.building} className="retro-button text-xs px-4 py-2 flex items-center gap-1.5">
                    <Upload className="h-3 w-3" /> ENTREGAR (+{POINTS.WEEKLY_REPORT} pts)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col min-h-0" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
        <div className="p-3 shrink-0 flex items-center justify-between" style={{ borderBottom: "1.5px solid #1a1a1a", background: P.teal + "20" }}>
          <span className="text-xs font-bold tracking-widest text-zinc-700">HISTORIAL ({allUpdates.length})</span>
          {viewUpdate && (
            <button onClick={() => setViewUpdate(null)} className="text-xs text-zinc-400 hover:text-zinc-700 flex items-center gap-1">← Lista</button>
          )}
        </div>
        {detailUpdate ? (
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold" style={{ background: P.teal, border: "1px solid #1a1a1a", padding: "1px 8px" }}>Sprint {detailUpdate.sprint_week}</span>
            </div>
            <div>
              <div className="text-zinc-500 text-xs font-bold tracking-wider mb-0.5">CONSTRUYENDO</div>
              <p className="text-zinc-800 text-xs">{detailUpdate.building}</p>
            </div>
            <div className="flex items-center gap-2 pt-1" style={{ borderTop: "1px solid #1a1a1a15" }}>
              <span className="text-zinc-400 text-xs">⭐ {detailUpdate.votes_received} votos</span>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {allUpdates.length === 0 && <p className="text-zinc-400 text-xs p-3 text-center">Aún no entregaste ningún reporte</p>}
              {pageUpdates.map(u => (
                <button key={u.id} onClick={() => setViewUpdate(u.id)} className="w-full text-left p-2"
                        style={{ border: "1.5px solid #1a1a1a15", background: "#fafafa" }}>
                  <div className="flex items-start justify-between gap-1">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-xs font-bold text-zinc-700">Sprint {u.sprint_week}</span>
                      </div>
                      <p className="text-zinc-500 text-xs truncate">{u.building}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-zinc-400 text-xs">⭐ {u.votes_received}</div>
                      <ChevronRight className="h-3 w-3 text-zinc-300 ml-auto mt-0.5" />
                    </div>
                  </div>
                </button>
              ))}
            </div>
            {totalPages > 1 && (
              <div className="flex items-center justify-between p-2 shrink-0" style={{ borderTop: "1.5px solid #1a1a1a15" }}>
                <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
                        className="text-xs px-2 py-1 font-bold disabled:opacity-30" style={{ border: "1.5px solid #1a1a1a" }}>← Ant</button>
                <span className="text-zinc-400 text-xs">{page + 1} / {totalPages}</span>
                <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page === totalPages - 1}
                        className="text-xs px-2 py-1 font-bold disabled:opacity-30" style={{ border: "1.5px solid #1a1a1a" }}>Sig →</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

// ── Classes Tab ─────────────────────────────────────────────────────────────
function ClassesTab({ dbClasses }: { dbClasses: DBClass[] }) {
  const completed = dbClasses.filter(c => c.status === "completed")
  const upcoming = dbClasses.filter(c => c.status !== "completed")
  const nextClass = upcoming[0]

  const categoryBg: Record<string, string> = {
    entrepreneurship: P.yellow,
    technology: P.blue,
    "soft-skills": P.purple,
    communication: P.pink,
  }

  return (
    <div className="flex flex-col gap-4 h-full min-h-0">
      {nextClass && (
        <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a", flexShrink: 0 }}>
          <div className="p-3" style={{ borderBottom: "1.5px solid #1a1a1a", background: P.blue + "25" }}>
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold px-2 py-0.5 mb-2 inline-block" style={{ background: P.blue, border: "1.5px solid #1a1a1a" }}>
                  PRÓXIMA CLASE — Semana {nextClass.week}
                </span>
                <h3 className="font-bold text-zinc-900 text-base">{nextClass.title}</h3>
                <p className="text-zinc-500 text-xs mt-0.5">{nextClass.description ?? nextClass.week_focus}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs text-zinc-500 mt-2 mb-3">
              <span>📅 {new Date(nextClass.date).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })}</span>
              <span>🕕 {nextClass.time} hs</span>
              <span>⏱ {nextClass.duration} min</span>
            </div>
            <a href={nextClass.meet_link} target="_blank" rel="noopener noreferrer">
              <button className="retro-button text-xs px-4 py-2 flex items-center gap-2">
                <Video className="h-3.5 w-3.5" /> UNIRSE AL MEET
              </button>
            </a>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 flex-1 min-h-0">
        <div className="flex flex-col min-h-0" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <div className="p-3 shrink-0" style={{ borderBottom: "1.5px solid #1a1a1a", background: P.teal + "20" }}>
            <span className="text-xs font-bold tracking-widest text-zinc-700">CLASES COMPLETADAS ({completed.length})</span>
          </div>
          <div className="overflow-y-auto flex-1 p-1.5 space-y-1">
            {completed.length === 0 && <p className="text-zinc-400 text-xs p-3 text-center">Aún no hay clases completadas</p>}
            {completed.map(cls => (
              <div key={cls.id} className="flex items-center gap-2 px-2 py-1.5" style={{ border: "1px solid #1a1a1a15", background: "#fafafa" }}>
                <span className="text-xs font-bold text-zinc-400 w-4 shrink-0">S{cls.week}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-zinc-800 text-xs font-medium leading-tight truncate">{cls.title}</div>
                </div>
                <span className="text-xs font-bold shrink-0 px-1" style={{ background: categoryBg[cls.category] ?? P.yellow, border: "1px solid #1a1a1a10", fontSize: "9px" }}>
                  {cls.category.slice(0, 4)}
                </span>
                <Link href={`/class/${cls.id}`}>
                  <button className="shrink-0 p-0.5" style={{ border: "1px solid #1a1a1a", background: P.teal }}>
                    <Video className="h-2.5 w-2.5" />
                  </button>
                </Link>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col min-h-0" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <div className="p-3 shrink-0" style={{ borderBottom: "1.5px solid #1a1a1a", background: P.blue + "20" }}>
            <span className="text-xs font-bold tracking-widest text-zinc-700">PRÓXIMAS CLASES ({upcoming.slice(1).length})</span>
          </div>
          <div className="overflow-y-auto flex-1 p-1.5 space-y-1">
            {upcoming.slice(1).map(cls => (
              <Link key={cls.id} href={`/class/${cls.id}`} className="flex items-center gap-2 px-2 py-1.5 opacity-70 hover:opacity-100"
                    style={{ border: "1px solid #1a1a1a15", background: "#fafafa" }}>
                <span className="text-xs font-bold text-zinc-400 w-4 shrink-0">S{cls.week}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-zinc-700 text-xs font-medium truncate">{cls.title}</div>
                  <div className="text-zinc-400 text-xs" style={{ fontSize: "10px" }}>
                    {new Date(cls.date).toLocaleDateString("es-AR", { day: "numeric", month: "short" })} · {cls.time}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Dashboard ───────────────────────────────────────────────────────────────
export default function Dashboard() {
  const [currentUser, setCurrentUser] = useState<DashUser | null>(null)
  const [activeTab, setActiveTab]     = useState("inicio")
  const [openConvId, setOpenConvId]   = useState<string | null>(null)
  const [edition, setEdition]         = useState<DBBootcampEdition | null>(null)
  const [dbStudents, setDbStudents]   = useState<{ id: string; name: string; score: number; team_id: string | null }[]>([])
  const [dbClasses, setDbClasses]     = useState<DBClass[]>([])
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) { router.push("/login"); return }

      const { data: profile } = await supabase.from("users").select("*").eq("id", authUser.id).single()
      if (!profile) { router.push("/onboarding"); return }
      if (profile.role === "admin") { router.push("/admin"); return }
      if (!profile.onboarding_completed) { router.push("/onboarding"); return }

      const u: DashUser = {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        score: profile.score,
        streak: profile.streak,
        level: profile.level,
        loginStreak: profile.login_streak,
        isSoloFounder: profile.is_solo_founder,
        teamId: profile.team_id ?? undefined,
        projectId: profile.project_id ?? undefined,
      }
      setCurrentUser(u)

      const { data: ed } = await supabase.from("bootcamp_editions").select("*").eq("status", "active").maybeSingle()
      setEdition(ed)
      const { data: studs } = await supabase.from("users").select("id, name, score, team_id")
        .eq("role", "student").order("score", { ascending: false }).limit(10)
      setDbStudents(studs ?? [])
      if (ed) {
        const { data: cls } = await supabase.from("classes").select("*").eq("edition_id", ed.id).order("week", { ascending: true })
        setDbClasses(cls ?? [])
      }

      // Daily login (idempotent — once per day)
      import("@/app/actions/gamification").then(m => m.recordDailyLogin())
    }
    load()
  }, [router, supabase])

  if (!currentUser) return null

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push("/")
  }

  const handleOpenAgentChat = () => {
    setActiveTab("chats")
    setOpenConvId("__agent__")
  }

  const handleOpenMessage = async (peerId: string) => {
    const { getOrCreateConversation } = await import("@/app/actions/messages")
    const result = await getOrCreateConversation(peerId)
    if (result.error || !result.data) { alert(result.error ?? "No se pudo iniciar la conversación"); return }
    setActiveTab("chats")
    setOpenConvId(result.data.id)
  }

  const phaseLabel = edition ? PHASES_MAP[edition.phase] ?? edition.phase : null

  return (
    <div className="font-mono text-zinc-900" style={{ height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <AppNavBar user={{ name: currentUser.name, score: currentUser.score, agentId: undefined } as any}
                 onLogout={handleLogout} showNav={false} />

      <div className="flex-1 flex flex-col overflow-hidden container mx-auto px-4 max-w-6xl py-3">
        {/* Phase banner */}
        {edition ? (
          <div className="flex items-center gap-3 p-2.5 mb-3 shrink-0" style={{ border: "1.5px solid #1a1a1a20", background: "#fff" }}>
            <div className="w-2 h-2 rounded-full animate-pulse shrink-0" style={{ background: P.teal }} />
            <div className="flex-1 text-xs text-zinc-600">
              <span className="font-bold text-zinc-900">{edition.name}</span>
              {" · "}Semana {edition.current_week}
              {edition.current_sprint_week > 0 && <>{" · "}Sprint {edition.current_sprint_week}</>}
              {phaseLabel && <>{" · "}<span className="font-semibold">{phaseLabel}</span></>}
            </div>
            <span className="text-xs font-bold px-2 py-0.5 shrink-0" style={{ background: P.teal, border: "1.5px solid #1a1a1a" }}>ACTIVO</span>
          </div>
        ) : (
          <div className="flex items-center gap-3 p-2.5 mb-3 shrink-0" style={{ border: "1.5px solid #1a1a1a20", background: "#fff" }}>
            <div className="w-2 h-2 rounded-full animate-pulse shrink-0" style={{ background: P.purple }} />
            <div className="flex-1 text-xs text-zinc-600">
              <span className="font-bold text-zinc-900">Builder Mode</span>
              <span className="text-zinc-400 ml-1">· No hay cohorte activa — esperá que el admin lance una</span>
            </div>
            <span className="text-xs font-bold px-2 py-0.5 shrink-0" style={{ background: P.purple + "40", border: "1.5px solid #1a1a1a" }}>BUILDER</span>
          </div>
        )}

        {/* Tab nav */}
        <div className="shrink-0 mb-3 flex gap-1 flex-wrap">
          {[
            { value: "inicio",    label: "INICIO",         color: P.yellow },
            { value: "update",    label: "UPDATE SEMANAL", color: P.teal },
            { value: "equipo",    label: "EQUIPO",         color: P.pink },
            { value: "clases",    label: "CLASES",         color: P.blue },
            { value: "comunidad", label: "COMUNIDAD",      color: P.purple },
            { value: "chats",     label: "CHATS",          color: "#06D6A0" },
          ].map(tab => (
            <button key={tab.value} onClick={() => setActiveTab(tab.value)}
                    className="text-xs font-bold px-3 py-2 transition-all"
                    style={{
                      border: "1.5px solid #1a1a1a",
                      background: activeTab === tab.value ? tab.color : "transparent",
                      color: "#1a1a1a",
                      boxShadow: activeTab === tab.value ? "2px 2px 0 #1a1a1a" : "none",
                    }}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="flex-1 min-h-0 overflow-hidden">
          {activeTab === "inicio" && (
            <div className="grid grid-cols-3 gap-4 h-full">
              <div className="col-span-2 flex flex-col gap-4 overflow-y-auto pr-1">
                <ScoreCard user={currentUser} edition={edition} />
                <AgentPreview userId={currentUser.id} onOpenChat={handleOpenAgentChat} />
              </div>
              <div className="flex flex-col gap-4 overflow-y-auto pr-1">
                <LeaderboardPreview dbStudents={dbStudents} />
                <PointsGuide user={currentUser} />
              </div>
            </div>
          )}
          {activeTab === "update" && <UpdateSemanalTab user={currentUser} edition={edition} />}
          {activeTab === "equipo" && (
            <EquipoTab user={{ id: currentUser.id, teamId: currentUser.teamId, isSoloFounder: currentUser.isSoloFounder }} />
          )}
          {activeTab === "clases" && (
            <div className="h-full flex flex-col"><ClassesTab dbClasses={dbClasses} /></div>
          )}
          {activeTab === "comunidad" && <ComunidadDashTab currentUserId={currentUser.id} onMessage={handleOpenMessage} />}
          {activeTab === "chats" && <ChatsTab currentUserId={currentUser.id} openConvId={openConvId} />}
        </div>
      </div>

      <FloatingAgentChat userId={currentUser.id} onOpenFull={handleOpenAgentChat} />
    </div>
  )
}
