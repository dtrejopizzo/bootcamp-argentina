"use client"

import { useState, useEffect, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import {
  Terminal, Users, BookOpen, Bot, LogOut, AlertCircle, CheckCircle, Clock,
  Zap, Plus, X, Edit2, Trash2, ChevronRight, Trophy, Calendar, Play, Square,
} from "lucide-react"
import { type BootcampPhase, POINTS } from "@/lib/auth"
import { useRouter } from "next/navigation"
import type { DBBootcampEdition, DBUser, DBClass, DBProject } from "@/lib/supabase/types"

// ── Palette ───────────────────────────────────────────────────────────────────
const P = {
  yellow: "#FCB832",
  pink:   "#F72585",
  blue:   "#4CC9F0",
  teal:   "#06D6A0",
  purple: "#B388FF",
  ink:    "#1a1a1a",
  cream:  "#FEF6E4",
}

const PHASES: { value: BootcampPhase; label: string }[] = [
  { value: "discovery_1",    label: "Discovery — Sem 1" },
  { value: "discovery_2",    label: "Discovery — Sem 2" },
  { value: "formation",      label: "Formación de Equipos" },
  { value: "sprint_report",  label: "Sprint — Reporte" },
  { value: "sprint_voting",  label: "Sprint — Votación" },
  { value: "sprint_results", label: "Sprint — Resultados" },
  { value: "demo_day",       label: "Demo Day" },
  { value: "completed",      label: "Finalizado" },
]

const CATEGORIES = ["entrepreneurship", "technology", "soft-skills", "communication"] as const
const CAT_LABELS: Record<string, string> = {
  entrepreneurship: "Emprendimiento",
  technology:       "Tecnología",
  "soft-skills":    "Soft Skills",
  communication:    "Comunicación",
}
const CAT_COLOR: Record<string, string> = {
  entrepreneurship: P.yellow,
  technology:       P.blue,
  "soft-skills":    P.purple,
  communication:    P.pink,
}

// ── Shared cell style ─────────────────────────────────────────────────────────
const TH = "text-xs font-bold text-zinc-500 tracking-wider px-3 py-2"
const TD = "px-3 py-2.5 text-xs"

// ── Modal wrapper ─────────────────────────────────────────────────────────────
function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.5)" }}>
      <div
        className="relative flex flex-col font-mono"
        style={{
          width: wide ? "min(90vw, 860px)" : "min(90vw, 560px)",
          maxHeight: "85vh",
          border: "2px solid #1a1a1a",
          background: "#fff",
          boxShadow: "8px 8px 0 #1a1a1a",
        }}
      >
        <div className="flex items-center justify-between p-4 shrink-0" style={{ borderBottom: "2px solid #1a1a1a", background: P.yellow }}>
          <span className="font-bold text-zinc-900 text-sm tracking-wider">{title}</span>
          <button onClick={onClose} className="p-1" style={{ border: "1.5px solid #1a1a1a" }}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {children}
        </div>
      </div>
    </div>
  )
}

// ── Cohortes Tab ─────────────────────────────────────────────────────────────
function CohortesTab({ editions, onRefresh }: { editions: DBBootcampEdition[]; onRefresh: () => void }) {
  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({ name: "", edition_number: 1, start_date: "", description: "" })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const activeEdition = editions.find(e => e.status === "active")

  const handleCreate = async () => {
    if (!form.name || !form.start_date) { setError("Nombre y fecha de inicio son obligatorios"); return }
    setSaving(true)
    setError("")
    const { createEdition } = await import("@/app/actions/classes")
    const result = await createEdition(form)
    if (result.error) { setError(result.error); setSaving(false); return }
    setSaving(false)
    setCreating(false)
    setForm({ name: "", edition_number: editions.length + 1, start_date: "", description: "" })
    onRefresh()
  }

  const handleActivate = async (id: string) => {
    const { activateEdition } = await import("@/app/actions/classes")
    await activateEdition(id)
    onRefresh()
  }

  const handleClose = async (id: string) => {
    const { closeEdition } = await import("@/app/actions/classes")
    await closeEdition(id)
    onRefresh()
  }

  const handleUpdatePhase = async (editionId: string, phase: string) => {
    const { updatePhase } = await import("@/app/actions/classes")
    await updatePhase(editionId, phase)
    onRefresh()
  }

  const handleUpdateEdition = async (id: string, updates: Partial<DBBootcampEdition>) => {
    const { updateEdition } = await import("@/app/actions/classes")
    await updateEdition(id, updates)
    onRefresh()
  }

  const statusColor = (s: string) => s === "active" ? P.teal : s === "draft" ? P.blue : "#999"
  const statusLabel = (s: string) => s === "active" ? "ACTIVA" : s === "draft" ? "BORRADOR" : "FINALIZADA"

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-zinc-500">{editions.length} cohorte(s)</span>
        <button
          onClick={() => { setCreating(true); setForm({ name: "", edition_number: editions.length + 1, start_date: "", description: "" }) }}
          className="text-xs px-3 py-1.5 font-bold flex items-center gap-1.5"
          style={{ border: "1.5px solid #1a1a1a", background: P.yellow, boxShadow: "2px 2px 0 #1a1a1a" }}
        >
          <Plus className="h-3 w-3" /> NUEVA COHORTE
        </button>
      </div>

      {/* No editions */}
      {editions.length === 0 && !creating && (
        <div className="text-center py-16" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <Calendar className="h-10 w-10 text-zinc-300 mx-auto mb-3" />
          <p className="text-zinc-500 text-sm mb-1">No hay cohortes creadas</p>
          <p className="text-zinc-400 text-xs mb-4">Creá la primera cohorte para empezar el bootcamp.</p>
          <button
            onClick={() => setCreating(true)}
            className="text-xs font-bold px-5 py-2.5"
            style={{ border: "1.5px solid #1a1a1a", background: P.yellow, boxShadow: "2px 2px 0 #1a1a1a" }}
          >
            CREAR COHORTE
          </button>
        </div>
      )}

      {/* Create form modal */}
      {creating && (
        <Modal title="NUEVA COHORTE" onClose={() => setCreating(false)}>
          <div className="space-y-4">
            <div>
              <div className="text-xs font-bold text-zinc-600 tracking-wider mb-1">NOMBRE *</div>
              <input value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))}
                placeholder="Ej: Argentina 4.0 — Cohorte 1"
                className="w-full text-xs px-2 py-1.5 font-mono" style={{ border: "1.5px solid #1a1a1a", outline: "none" }} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-bold text-zinc-600 tracking-wider mb-1">NUMERO DE EDICION</div>
                <input type="number" value={form.edition_number} onChange={e => setForm(f => ({...f, edition_number: Number(e.target.value)}))}
                  className="w-full text-xs px-2 py-1.5 font-mono" style={{ border: "1.5px solid #1a1a1a", outline: "none" }} min={1} />
              </div>
              <div>
                <div className="text-xs font-bold text-zinc-600 tracking-wider mb-1">FECHA DE INICIO *</div>
                <input type="date" value={form.start_date} onChange={e => setForm(f => ({...f, start_date: e.target.value}))}
                  className="w-full text-xs px-2 py-1.5 font-mono" style={{ border: "1.5px solid #1a1a1a", outline: "none" }} />
              </div>
            </div>
            <div>
              <div className="text-xs font-bold text-zinc-600 tracking-wider mb-1">DESCRIPCION</div>
              <textarea value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))}
                placeholder="Breve descripcion de la cohorte"
                className="w-full text-xs px-2 py-1.5 font-mono resize-none" style={{ border: "1.5px solid #1a1a1a", outline: "none" }} rows={2} />
            </div>
            {error && <div className="text-red-600 text-xs p-2" style={{ border: "1.5px solid #ef4444" }}>Error: {error}</div>}
            <div className="flex justify-end gap-2">
              <button onClick={() => setCreating(false)} className="text-xs px-4 py-2 font-bold" style={{ border: "1.5px solid #1a1a1a" }}>Cancelar</button>
              <button onClick={handleCreate} disabled={saving} className="text-xs px-4 py-2 font-bold" style={{ border: "1.5px solid #1a1a1a", background: P.yellow, boxShadow: "2px 2px 0 #1a1a1a" }}>
                {saving ? "CREANDO..." : "CREAR COHORTE"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edition cards */}
      {editions.map(ed => (
        <div key={ed.id} style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <div className="p-4" style={{ borderBottom: "1.5px solid #1a1a1a", background: ed.status === "active" ? P.teal + "15" : ed.status === "draft" ? P.blue + "15" : "#fafafa" }}>
            <div className="flex items-start justify-between">
              <div>
                <div className="text-zinc-500 text-xs font-bold tracking-wider mb-0.5">COHORTE #{ed.edition_number}</div>
                <h2 className="font-bold text-zinc-900 text-lg">{ed.name}</h2>
                {ed.description && <p className="text-zinc-500 text-xs mt-0.5">{ed.description}</p>}
                <div className="text-zinc-500 text-xs mt-1">
                  Inicio: {new Date(ed.start_date).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2 py-1" style={{ background: statusColor(ed.status), border: "1.5px solid #1a1a1a", boxShadow: "2px 2px 0 #1a1a1a" }}>
                  {statusLabel(ed.status)}
                </span>
              </div>
            </div>
          </div>

          <div className="p-4 space-y-4">
            {/* Actions */}
            <div className="flex gap-2 flex-wrap">
              {ed.status === "draft" && (
                <button onClick={() => handleActivate(ed.id)} className="text-xs px-3 py-1.5 font-bold flex items-center gap-1"
                  style={{ border: "1.5px solid #1a1a1a", background: P.teal, boxShadow: "2px 2px 0 #1a1a1a" }}>
                  <Play className="h-3 w-3" /> ACTIVAR
                </button>
              )}
              {ed.status === "active" && (
                <button onClick={() => handleClose(ed.id)} className="text-xs px-3 py-1.5 font-bold flex items-center gap-1"
                  style={{ border: "1.5px solid #1a1a1a", background: P.pink, boxShadow: "2px 2px 0 #1a1a1a" }}>
                  <Square className="h-3 w-3" /> CERRAR COHORTE
                </button>
              )}
            </div>

            {/* Phase selector — only for active edition */}
            {ed.status === "active" && (
              <div>
                <div className="text-zinc-500 text-xs font-bold tracking-wider mb-2">FASE ACTUAL</div>
                <div className="flex flex-wrap gap-2">
                  {PHASES.map(ph => (
                    <button
                      key={ph.value}
                      onClick={() => handleUpdatePhase(ed.id, ph.value)}
                      className="text-xs px-2.5 py-1.5 font-bold transition-all"
                      style={{
                        border: "1.5px solid #1a1a1a",
                        background: ed.phase === ph.value ? P.yellow : "transparent",
                        boxShadow: ed.phase === ph.value ? "2px 2px 0 #1a1a1a" : "none",
                      }}
                    >
                      {ph.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Week/Sprint controls for active edition */}
            {ed.status === "active" && (
              <div className="grid grid-cols-4 gap-3">
                <div>
                  <div className="text-xs font-bold text-zinc-500 mb-1">SEMANA</div>
                  <div className="flex items-center gap-2">
                    <input type="number" value={ed.current_week} min={0} max={10}
                      onChange={e => handleUpdateEdition(ed.id, { current_week: Number(e.target.value) })}
                      className="w-16 text-xs px-2 py-1 font-mono text-center" style={{ border: "1.5px solid #1a1a1a", outline: "none" }} />
                    <span className="text-zinc-400 text-xs">/10</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs font-bold text-zinc-500 mb-1">SPRINT</div>
                  <div className="flex items-center gap-2">
                    <input type="number" value={ed.current_sprint_week} min={0} max={8}
                      onChange={e => handleUpdateEdition(ed.id, { current_sprint_week: Number(e.target.value) })}
                      className="w-16 text-xs px-2 py-1 font-mono text-center" style={{ border: "1.5px solid #1a1a1a", outline: "none" }} />
                    <span className="text-zinc-400 text-xs">/8</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs font-bold text-zinc-500 mb-1">DEADLINE REPORTE</div>
                  <input type="datetime-local" value={ed.report_deadline?.slice(0, 16) ?? ""}
                    onChange={e => handleUpdateEdition(ed.id, { report_deadline: e.target.value })}
                    className="w-full text-xs px-2 py-1 font-mono" style={{ border: "1.5px solid #1a1a1a", outline: "none" }} />
                </div>
                <div>
                  <div className="text-xs font-bold text-zinc-500 mb-1">DEADLINE VOTACION</div>
                  <input type="datetime-local" value={ed.voting_deadline?.slice(0, 16) ?? ""}
                    onChange={e => handleUpdateEdition(ed.id, { voting_deadline: e.target.value })}
                    className="w-full text-xs px-2 py-1 font-mono" style={{ border: "1.5px solid #1a1a1a", outline: "none" }} />
                </div>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Overview Tab ──────────────────────────────────────────────────────────────
function OverviewTab({ edition, students, projects, classes }: {
  edition: DBBootcampEdition | null; students: DBUser[]; projects: DBProject[]; classes: DBClass[]
}) {
  const activeStudents = students.filter(s => s.days_inactive <= 2).length
  const atRisk = students.filter(s => s.days_inactive >= 3 && s.days_inactive <= 6).length
  const inactive = students.filter(s => s.days_inactive >= 7).length

  return (
    <div className="space-y-4">
      {/* Edition banner */}
      {edition ? (
        <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <div className="p-4" style={{ borderBottom: "1.5px solid #1a1a1a", background: P.yellow + "30" }}>
            <div className="flex items-start justify-between">
              <div>
                <div className="text-zinc-500 text-xs mb-0.5 font-bold tracking-wider">BOOTCAMP ACTIVO</div>
                <h2 className="font-bold text-zinc-900 text-lg">{edition.name}</h2>
                <div className="text-zinc-600 text-xs mt-0.5">
                  Semana {edition.current_week}/10 · Sprint {edition.current_sprint_week}/8
                  {" · "}{PHASES.find(p => p.value === edition.phase)?.label ?? edition.phase}
                </div>
              </div>
              <span className="text-xs font-bold px-2 py-1" style={{ background: P.teal, border: "1.5px solid #1a1a1a", boxShadow: "2px 2px 0 #1a1a1a" }}>ACTIVO</span>
            </div>
          </div>
          <div className="p-4">
            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: CheckCircle, value: activeStudents, label: "activos",   color: P.teal },
                { icon: AlertCircle, value: atRisk,         label: "en riesgo", color: P.yellow },
                { icon: Clock,       value: inactive,       label: "inactivos", color: P.pink },
              ].map((s, i) => (
                <div key={i} className="text-center p-3" style={{ border: "1.5px solid #1a1a1a", background: s.color + "15" }}>
                  <s.icon className="h-4 w-4 mx-auto mb-1" style={{ color: s.color }} />
                  <div className="font-bold text-xl" style={{ color: s.color }}>{s.value}</div>
                  <div className="text-zinc-500 text-xs">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center p-8" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <Calendar className="h-10 w-10 text-zinc-300 mx-auto mb-3" />
          <p className="text-zinc-500 text-sm">No hay cohorte activa</p>
          <p className="text-zinc-400 text-xs mt-1">Creá una cohorte en la pestaña COHORTES y activala.</p>
        </div>
      )}

      {/* Quick stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total pioneers",     value: students.length, color: P.blue,   icon: Users },
          { label: "Equipos",            value: 0,               color: P.purple, icon: Trophy },
          { label: "Proyectos activos",  value: projects.filter(p => p.status === "active").length, color: P.yellow, icon: Zap },
          { label: "Clases creadas",     value: classes.length,  color: P.teal,   icon: BookOpen },
        ].map((s, i) => (
          <div key={i} className="text-center p-4" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "3px 3px 0 #1a1a1a" }}>
            <s.icon className="h-4 w-4 mx-auto mb-1.5" style={{ color: s.color }} />
            <div className="font-bold text-2xl" style={{ color: s.color }}>{s.value}</div>
            <div className="text-zinc-500 text-xs">{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Pioneer Detail Modal ──────────────────────────────────────────────────────
function PioneerModal({ user, onClose }: { user: DBUser; onClose: () => void }) {
  const [project, setProject] = useState<DBProject | null>(null)

  useEffect(() => {
    if (user.project_id) {
      const supabase = createClient()
      supabase.from("projects").select("*").eq("id", user.project_id).single().then(({ data }) => setProject(data))
    }
  }, [user.project_id])

  return (
    <Modal title={`PIONEER — ${user.name.toUpperCase()}`} onClose={onClose} wide>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center gap-4 p-3" style={{ border: "1.5px solid #1a1a1a", background: P.yellow + "20" }}>
          <span className="text-4xl">👤</span>
          <div className="flex-1">
            <div className="font-bold text-zinc-900 text-base">{user.name}</div>
            <div className="text-zinc-500 text-xs">{user.email}</div>
            <div className="flex gap-2 mt-1 flex-wrap">
              <span className="text-xs font-bold px-1.5 py-0.5" style={{ background: P.yellow, border: "1px solid #1a1a1a" }}>{user.level}</span>
              <span className="text-xs font-bold px-1.5 py-0.5" style={{ border: "1px solid #1a1a1a" }}>{user.is_solo_founder ? "Solo Founder" : user.team_id ? "Equipo" : "Sin equipo"}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="font-bold text-2xl text-zinc-900">{user.score.toLocaleString()}</div>
            <div className="text-zinc-500 text-xs">puntos</div>
          </div>
        </div>

        {/* Activity */}
        <div>
          <div className="text-xs font-bold tracking-wider text-zinc-500 mb-2">ACTIVIDAD</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { label: "Primera entrada",  value: new Date(user.joined_at).toLocaleDateString("es-AR") },
              { label: "Ultimo acceso",    value: user.last_login },
              { label: "Dias inactivo",    value: `${user.days_inactive}d` },
              { label: "Streak actual",    value: `${user.login_streak}d` },
            ].map((s, i) => (
              <div key={i} className="p-2 text-center" style={{ border: "1px solid #1a1a1a15", background: "#fafafa" }}>
                <div className="font-bold text-zinc-900 text-sm">{s.value}</div>
                <div className="text-zinc-400 text-xs">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Score */}
        <div>
          <div className="text-xs font-bold tracking-wider text-zinc-500 mb-2">PUNTAJE</div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Score total", value: user.score.toLocaleString() + " pts" },
              { label: "Nivel",       value: user.level },
            ].map((s, i) => (
              <div key={i} className="flex items-center justify-between p-2" style={{ border: "1px solid #1a1a1a15", background: "#fafafa" }}>
                <span className="text-zinc-500 text-xs">{s.label}</span>
                <span className="font-bold text-zinc-900 text-xs">{s.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Project */}
        {project && (
          <div>
            <div className="text-xs font-bold tracking-wider text-zinc-500 mb-2">PROYECTO</div>
            <div className="p-3 space-y-2" style={{ border: "1.5px solid #1a1a1a", background: "#fafafa" }}>
              <div className="font-bold text-zinc-900 text-sm">{project.name}</div>
              <div className="text-zinc-500 text-xs">{project.problem_statement}</div>
              {project.project_url && (
                <a href={project.project_url} target="_blank" rel="noopener noreferrer" className="text-xs font-bold" style={{ color: P.blue }}>
                  {project.project_url} ↗
                </a>
              )}
            </div>
          </div>
        )}

        {/* Profile */}
        <div>
          <div className="text-xs font-bold tracking-wider text-zinc-500 mb-2">PERFIL</div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Edad",      value: user.age ?? "—" },
              { label: "Genero",    value: user.gender === "M" ? "Masculino" : user.gender === "F" ? "Femenino" : "—" },
              { label: "Ciudad",    value: user.city ?? "—" },
              { label: "Provincia", value: user.province ?? "—" },
              { label: "Colegio",   value: user.school ?? "—" },
              { label: "Celular",   value: user.phone ?? "—" },
            ].map((s, i) => (
              <div key={i} className="flex items-center justify-between p-2" style={{ border: "1px solid #1a1a1a15", background: "#fafafa" }}>
                <span className="text-zinc-500 text-xs">{s.label}</span>
                <span className="font-bold text-zinc-900 text-xs">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  )
}

// ── Pioneers Tab ──────────────────────────────────────────────────────────────
function PioneersTab({ students }: { students: DBUser[] }) {
  const sorted = [...students].sort((a, b) => b.score - a.score)
  const [selected, setSelected] = useState<DBUser | null>(null)

  return (
    <>
      {sorted.length === 0 ? (
        <div className="text-center py-16" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <Users className="h-10 w-10 text-zinc-300 mx-auto mb-3" />
          <p className="text-zinc-500 text-sm">No hay estudiantes registrados</p>
          <p className="text-zinc-400 text-xs mt-1">Los estudiantes apareceran aca despues de completar el onboarding.</p>
        </div>
      ) : (
        <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <div className="grid items-center" style={{ gridTemplateColumns: "2fr 1fr 1.5fr 1fr 1fr", borderBottom: "2px solid #1a1a1a", background: P.yellow + "20" }}>
            <span className={TH}>PIONEER</span>
            <span className={TH}>SCORE</span>
            <span className={TH}>TIPO</span>
            <span className={TH}>NIVEL</span>
            <span className={TH}>ESTADO</span>
          </div>

          {sorted.map((u, i) => {
            const status = u.days_inactive <= 2 ? "active" : u.days_inactive <= 6 ? "at_risk" : "inactive"
            const statusCfg = {
              active:   { bg: P.teal,   label: "ACTIVO" },
              at_risk:  { bg: P.yellow, label: "EN RIESGO" },
              inactive: { bg: P.pink,   label: "INACTIVO" },
            }[status]
            return (
              <div
                key={u.id}
                className="grid items-center cursor-pointer transition-all"
                style={{
                  gridTemplateColumns: "2fr 1fr 1.5fr 1fr 1fr",
                  borderBottom: i < sorted.length - 1 ? "1px solid #1a1a1a15" : "none",
                }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = P.yellow + "10"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
                onClick={() => setSelected(u)}
              >
                <div className={`${TD} flex items-center gap-2`}>
                  <span className="shrink-0">👤</span>
                  <div className="min-w-0">
                    <div className="font-semibold text-zinc-900 text-xs truncate">{u.name}</div>
                    <div className="text-zinc-400 text-xs">{u.days_inactive === 0 ? "activo hoy" : `${u.days_inactive}d inactivo`}</div>
                  </div>
                </div>
                <div className={TD}>
                  <span className="font-bold text-zinc-900">{u.score.toLocaleString()}</span>
                </div>
                <div className={`${TD} text-zinc-600`}>
                  {u.is_solo_founder ? "Solo Founder" : u.team_id ? "Equipo" : "Sin equipo"}
                </div>
                <div className={TD}>
                  <span className="text-xs font-bold px-1.5 py-0.5" style={{ border: "1px solid #1a1a1a", background: P.yellow }}>
                    {u.level}
                  </span>
                </div>
                <div className={TD}>
                  <span className="text-xs font-bold px-1.5 py-0.5" style={{ background: statusCfg.bg, border: "1px solid #1a1a1a" }}>
                    {statusCfg.label}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {selected && <PioneerModal user={selected} onClose={() => setSelected(null)} />}
    </>
  )
}

// ── Class Form Modal ──────────────────────────────────────────────────────────
const EMPTY_CLASS_FORM = {
  title: "", description: "", instructor: "", week: 1, date: "", time: "18:00",
  category: "entrepreneurship" as DBClass["category"], duration: 90,
  meet_link: "", recording_url: "", ai_summary: "", presentation_url: "",
  week_focus: "", status: "upcoming" as DBClass["status"],
}

function ClassFormModal({
  cls,
  onClose,
  onSave,
}: {
  cls?: DBClass
  onClose: () => void
  onSave: (data: typeof EMPTY_CLASS_FORM) => void
}) {
  const [form, setForm] = useState(
    cls
      ? {
          title: cls.title, description: cls.description ?? "", instructor: cls.instructor,
          week: cls.week, date: cls.date, time: cls.time, category: cls.category,
          duration: cls.duration, meet_link: cls.meet_link,
          recording_url: cls.recording_url ?? "", ai_summary: cls.ai_summary ?? "",
          presentation_url: cls.presentation_url ?? "", week_focus: cls.week_focus,
          status: cls.status,
        }
      : { ...EMPTY_CLASS_FORM }
  )

  const f = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(prev => ({ ...prev, [key]: e.target.value }))

  const inputCls = "w-full text-xs px-2 py-1.5 font-mono" as const
  const inputStyle = { border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }
  const label = (txt: string) => <div className="text-xs font-bold text-zinc-600 tracking-wider mb-1">{txt}</div>

  return (
    <Modal title={cls ? "EDITAR CLASE" : "NUEVA CLASE"} onClose={onClose} wide>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            {label("TITULO *")}
            <input value={form.title} onChange={f("title")} className={inputCls} style={inputStyle} placeholder="Nombre de la clase" />
          </div>
          <div>
            {label("INSTRUCTOR")}
            <input value={form.instructor} onChange={f("instructor")} className={inputCls} style={inputStyle} placeholder="Nombre" />
          </div>
        </div>

        <div>
          {label("FOCO SEMANAL")}
          <textarea value={form.week_focus} onChange={f("week_focus")} className={`${inputCls} resize-none`} style={inputStyle} rows={2} placeholder="Tema de la semana" />
        </div>

        <div className="grid grid-cols-4 gap-3">
          <div>
            {label("SEMANA")}
            <input type="number" value={form.week} onChange={f("week")} className={inputCls} style={inputStyle} min={1} max={20} />
          </div>
          <div>
            {label("FECHA")}
            <input type="date" value={form.date} onChange={f("date")} className={inputCls} style={inputStyle} />
          </div>
          <div>
            {label("HORARIO")}
            <input type="time" value={form.time} onChange={f("time")} className={inputCls} style={inputStyle} />
          </div>
          <div>
            {label("DURACION (min)")}
            <input type="number" value={form.duration} onChange={f("duration")} className={inputCls} style={inputStyle} min={30} step={15} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            {label("CATEGORIA")}
            <select value={form.category} onChange={f("category")} className={inputCls} style={inputStyle}>
              {CATEGORIES.map(c => <option key={c} value={c}>{CAT_LABELS[c]}</option>)}
            </select>
          </div>
          <div>
            {label("ESTADO")}
            <select value={form.status} onChange={f("status")} className={inputCls} style={inputStyle}>
              <option value="upcoming">Proxima</option>
              <option value="live">En vivo</option>
              <option value="completed">Completada</option>
            </select>
          </div>
        </div>

        <div>
          {label("LINK DE MEET")}
          <input value={form.meet_link} onChange={f("meet_link")} className={inputCls} style={inputStyle} placeholder="https://meet.google.com/..." />
        </div>

        <div style={{ borderTop: "1.5px solid #1a1a1a15", paddingTop: "12px" }}>
          <div className="text-xs font-bold text-zinc-500 tracking-wider mb-3">POST-CLASE</div>
          <div className="space-y-3">
            <div>
              {label("URL DE GRABACION")}
              <input value={form.recording_url} onChange={f("recording_url")} className={inputCls} style={inputStyle} placeholder="https://..." />
            </div>
            <div>
              {label("URL DE PRESENTACION")}
              <input value={form.presentation_url} onChange={f("presentation_url")} className={inputCls} style={inputStyle} placeholder="https://..." />
            </div>
            <div>
              {label("RESUMEN DEL AGENTE (AI)")}
              <textarea value={form.ai_summary} onChange={f("ai_summary")} className={`${inputCls} resize-none`} style={inputStyle} rows={3} placeholder="Resumen generado automaticamente..." />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2" style={{ borderTop: "1.5px solid #1a1a1a15" }}>
          <button onClick={onClose} className="text-xs px-4 py-2 font-bold" style={{ border: "1.5px solid #1a1a1a" }}>
            Cancelar
          </button>
          <button
            onClick={() => onSave(form)}
            disabled={!form.title || !form.date}
            className="text-xs px-4 py-2 font-bold disabled:opacity-40"
            style={{ border: "1.5px solid #1a1a1a", background: P.yellow, boxShadow: "2px 2px 0 #1a1a1a" }}
          >
            {cls ? "GUARDAR CAMBIOS" : "CREAR CLASE"}
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ── Programa Tab ──────────────────────────────────────────────────────────────
function ProgramaTab({ classes: initialClasses, editionId, onRefresh }: { classes: DBClass[]; editionId: string | null; onRefresh: () => void }) {
  const [creating, setCreating] = useState(false)
  const [editing,  setEditing]  = useState<DBClass | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSave = async (form: typeof EMPTY_CLASS_FORM) => {
    setSaving(true)
    if (editing) {
      const { updateClass } = await import("@/app/actions/classes")
      await updateClass(editing.id, {
        title: form.title,
        description: form.week_focus,
        instructor: form.instructor,
        week: Number(form.week),
        date: form.date,
        time: form.time,
        category: form.category,
        duration: Number(form.duration),
        meet_link: form.meet_link,
        recording_url: form.recording_url || null,
        ai_summary: form.ai_summary || null,
        presentation_url: form.presentation_url || null,
        week_focus: form.week_focus,
        status: form.status,
      })
    } else {
      if (!editionId) { setSaving(false); return }
      const { createClass } = await import("@/app/actions/classes")
      await createClass({
        edition_id: editionId,
        title: form.title,
        description: form.week_focus,
        instructor: form.instructor,
        week: Number(form.week),
        date: form.date,
        time: form.time,
        category: form.category,
        duration: Number(form.duration),
        meet_link: form.meet_link,
        recording_drive_id: null,
        recording_url: form.recording_url || null,
        ai_summary: form.ai_summary || null,
        presentation_url: form.presentation_url || null,
        status: form.status,
        week_focus: form.week_focus,
      })
    }
    setSaving(false)
    setCreating(false)
    setEditing(null)
    onRefresh()
  }

  const handleDelete = async (id: string) => {
    const { deleteClass } = await import("@/app/actions/classes")
    await deleteClass(id)
    setDeleting(null)
    onRefresh()
  }

  const sorted = [...initialClasses].sort((a, b) => a.week - b.week)

  const statusCfg: Record<string, { label: string; bg: string; color: string }> = {
    upcoming:  { label: "PROXIMA",    bg: P.blue   + "20", color: P.blue   },
    live:      { label: "EN VIVO",    bg: P.pink   + "20", color: P.pink   },
    completed: { label: "COMPLETADA", bg: P.teal   + "20", color: P.teal   },
  }

  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-zinc-500">{initialClasses.length} clase(s) en el programa</span>
        <button
          onClick={() => setCreating(true)}
          disabled={!editionId}
          className="text-xs px-3 py-1.5 font-bold flex items-center gap-1.5 disabled:opacity-40"
          style={{ border: "1.5px solid #1a1a1a", background: P.yellow, boxShadow: "2px 2px 0 #1a1a1a" }}
        >
          <Plus className="h-3 w-3" /> NUEVA CLASE
        </button>
      </div>

      {!editionId && (
        <div className="text-center py-8 text-zinc-400 text-sm" style={{ border: "2px solid #1a1a1a20", background: "#fafafa" }}>
          Necesitas una cohorte activa para crear clases.
        </div>
      )}

      {sorted.length > 0 && (
        <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <div className="grid items-center" style={{ gridTemplateColumns: "40px 1.5fr 2fr 1fr 1fr 100px 80px", borderBottom: "2px solid #1a1a1a", background: P.teal + "20" }}>
            <span className={TH}>S</span>
            <span className={TH}>TITULO</span>
            <span className={TH}>FOCO</span>
            <span className={TH}>FECHA</span>
            <span className={TH}>CATEGORIA</span>
            <span className={TH}>ESTADO</span>
            <span className={TH}></span>
          </div>

          {sorted.map((cls, i) => {
            const cfg = statusCfg[cls.status] ?? statusCfg.upcoming
            return (
              <div
                key={cls.id}
                className="grid items-center transition-all"
                style={{ gridTemplateColumns: "40px 1.5fr 2fr 1fr 1fr 100px 80px", borderBottom: i < sorted.length - 1 ? "1px solid #1a1a1a15" : "none" }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = P.teal + "08"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
              >
                <div className={`${TD} font-bold text-zinc-500`}>S{cls.week}</div>
                <div className={TD}>
                  <div className="font-semibold text-zinc-900 text-xs truncate">{cls.title}</div>
                  <div className="text-zinc-400 text-xs">{cls.time}hs · {cls.duration}min</div>
                </div>
                <div className={`${TD} text-zinc-500 text-xs truncate`}>{cls.week_focus}</div>
                <div className={`${TD} text-zinc-600`}>{new Date(cls.date).toLocaleDateString("es-AR")}</div>
                <div className={TD}>
                  <span className="text-xs font-bold px-1.5 py-0.5" style={{ background: (CAT_COLOR[cls.category] ?? P.yellow) + "30", border: `1px solid ${CAT_COLOR[cls.category] ?? P.yellow}60` }}>
                    {(CAT_LABELS[cls.category] ?? cls.category).slice(0, 5)}
                  </span>
                </div>
                <div className={TD}>
                  <span className="text-xs font-bold px-1.5 py-0.5" style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.color}60` }}>
                    {cfg.label}
                  </span>
                </div>
                <div className={`${TD} flex gap-1`}>
                  <button onClick={() => setEditing(cls)} className="p-1" style={{ border: "1px solid #1a1a1a30" }} title="Editar">
                    <Edit2 className="h-3 w-3 text-zinc-500" />
                  </button>
                  <button onClick={() => setDeleting(cls.id)} className="p-1" style={{ border: "1px solid #1a1a1a30" }} title="Eliminar">
                    <Trash2 className="h-3 w-3 text-zinc-500" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {sorted.length === 0 && editionId && (
        <div className="text-center py-12 text-zinc-400 text-sm" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          No hay clases en el programa. Crea la primera.
        </div>
      )}

      {creating && <ClassFormModal onClose={() => setCreating(false)} onSave={handleSave} />}
      {editing && <ClassFormModal cls={editing} onClose={() => setEditing(null)} onSave={handleSave} />}

      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.5)" }}>
          <div className="font-mono" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "6px 6px 0 #1a1a1a", padding: "24px", maxWidth: "320px", width: "100%" }}>
            <div className="font-bold text-zinc-900 mb-2">Eliminar clase?</div>
            <div className="text-zinc-500 text-xs mb-4">Esta accion no se puede deshacer.</div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setDeleting(null)} className="text-xs px-3 py-1.5 font-bold" style={{ border: "1.5px solid #1a1a1a" }}>Cancelar</button>
              <button onClick={() => handleDelete(deleting)} className="text-xs px-3 py-1.5 font-bold" style={{ border: "1.5px solid #1a1a1a", background: P.pink, boxShadow: "2px 2px 0 #1a1a1a" }}>
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

// ── Admin Page ────────────────────────────────────────────────────────────────
export default function AdminPage() {
  const [currentUser, setCurrentUser] = useState<DBUser | null>(null)
  const [activeTab, setActiveTab] = useState("overview")
  const [editions, setEditions] = useState<DBBootcampEdition[]>([])
  const [students, setStudents] = useState<DBUser[]>([])
  const [projects, setProjects] = useState<DBProject[]>([])
  const [classes, setClasses] = useState<DBClass[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  const loadData = useCallback(async () => {
    // Load editions
    const { data: eds } = await supabase.from("bootcamp_editions").select("*").order("created_at", { ascending: false })
    setEditions(eds ?? [])

    // Load students
    const { data: users } = await supabase.from("users").select("*").eq("role", "student").order("score", { ascending: false })
    setStudents(users ?? [])

    // Load projects
    const { data: projs } = await supabase.from("projects").select("*").neq("status", "community")
    setProjects(projs ?? [])

    // Load classes
    const activeEd = (eds ?? []).find(e => e.status === "active")
    if (activeEd) {
      const { data: cls } = await supabase.from("classes").select("*").eq("edition_id", activeEd.id).order("week", { ascending: true })
      setClasses(cls ?? [])
    } else {
      setClasses([])
    }
  }, [supabase])

  useEffect(() => {
    async function init() {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) { router.push("/login"); return }

      const { data: profile } = await supabase.from("users").select("*").eq("id", authUser.id).single()
      if (!profile || profile.role !== "admin") { router.push("/dashboard"); return }

      setCurrentUser(profile)
      await loadData()
      setLoading(false)
    }
    init()
  }, [router]) // eslint-disable-line

  if (loading || !currentUser) return null

  const activeEdition = editions.find(e => e.status === "active") ?? null

  const TABS = [
    { value: "overview",  label: "OVERVIEW",  color: P.yellow },
    { value: "cohortes",  label: "COHORTES",  color: P.blue },
    { value: "pioneers",  label: `PIONEERS (${students.length})`, color: P.pink },
    { value: "programa",  label: `PROGRAMA (${classes.length})`,  color: P.teal },
  ]

  return (
    <div className="min-h-screen font-mono text-zinc-900" style={{ background: P.cream }}>
      {/* Header */}
      <header className="sticky top-0 z-50" style={{ borderBottom: "2px solid #1a1a1a", background: P.cream }}>
        <div className="container mx-auto px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-zinc-900" />
            <span className="font-bold text-zinc-900 text-sm tracking-wider">ADMIN — BOOTCAMP ARGENTINA</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-zinc-600 text-xs hidden sm:block">{currentUser.name}</span>
            <button
              onClick={async () => { await supabase.auth.signOut(); router.push("/") }}
              className="p-1.5"
              style={{ border: "1.5px solid #1a1a1a", background: "transparent" }}
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6 max-w-6xl">
        {/* Tab nav */}
        <div className="flex gap-1 mb-5" style={{ borderBottom: "2px solid #1a1a1a", paddingBottom: "0" }}>
          {TABS.map(tab => (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              className="text-xs font-bold px-4 py-2.5 transition-all"
              style={{
                border: "2px solid #1a1a1a",
                borderBottom: activeTab === tab.value ? `2px solid ${P.cream}` : "2px solid #1a1a1a",
                background: activeTab === tab.value ? tab.color : "transparent",
                marginBottom: activeTab === tab.value ? "-2px" : "0",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === "overview" && (
          <OverviewTab edition={activeEdition} students={students} projects={projects} classes={classes} />
        )}
        {activeTab === "cohortes" && (
          <CohortesTab editions={editions} onRefresh={loadData} />
        )}
        {activeTab === "pioneers" && (
          <PioneersTab students={students} />
        )}
        {activeTab === "programa" && (
          <ProgramaTab classes={classes} editionId={activeEdition?.id ?? null} onRefresh={loadData} />
        )}
      </div>
    </div>
  )
}
