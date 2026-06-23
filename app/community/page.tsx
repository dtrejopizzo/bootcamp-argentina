"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Archive, BookOpen, Calendar, Clock, ExternalLink, Rocket, Search, Star, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { AppNavBar } from "@/components/AppNavBar"
import type { DBProject } from "@/lib/supabase/types"

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const days = Math.floor(diff / 86400000)
  if (days < 1) return "hoy"
  if (days < 7) return `hace ${days} días`
  if (days < 30) return `hace ${Math.floor(days / 7)} semanas`
  if (days < 365) return `hace ${Math.floor(days / 30)} meses`
  return `hace ${Math.floor(days / 365)} años`
}

function ProjectModal({ project, onClose }: { project: DBProject; onClose: () => void }) {
  const started = new Date(project.created_at).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" })
  const closed = project.closed_at ? new Date(project.closed_at).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" }) : null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.5)" }} onClick={onClose}>
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto"
           style={{ background: "#fff", border: "2px solid #1a1a1a", boxShadow: "6px 6px 0 #1a1a1a" }}
           onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between p-5" style={{ borderBottom: "1.5px solid #1a1a1a" }}>
          <div>
            <div className="text-xs text-zinc-400 mb-1">{project.community_edition ?? ""}</div>
            <h2 className="font-bold text-xl">{project.name}</h2>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-xs text-zinc-500 flex items-center gap-1"><Calendar className="h-3 w-3" /> Inició {started}</span>
              <span className="text-xs text-zinc-500 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {closed ? `Cerrado ${closed}` : `Activo · ${timeAgo(project.created_at)}`}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5" style={{ border: "1.5px solid #1a1a1a" }}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div className="p-3" style={{ border: "1.5px solid #1a1a1a20", background: "#fafafa" }}>
            <div className="text-xs font-mono text-zinc-400 mb-1 tracking-widest">PROBLEMA</div>
            <p className="text-zinc-800 text-sm leading-relaxed">{project.problem_statement}</p>
          </div>
          {project.solution_idea && (
            <div className="p-3" style={{ border: "1.5px solid #1a1a1a20" }}>
              <div className="text-xs font-mono text-zinc-400 mb-1 tracking-widest">SOLUCIÓN</div>
              <p className="text-zinc-700 text-sm leading-relaxed">{project.solution_idea}</p>
            </div>
          )}
          {project.target_audience && (
            <div className="p-3" style={{ border: "1.5px solid #1a1a1a20" }}>
              <div className="text-xs font-mono text-zinc-400 mb-1 tracking-widest">AUDIENCIA</div>
              <p className="text-zinc-700 text-sm">{project.target_audience}</p>
            </div>
          )}
          {(project.project_url || project.github_url) && (
            <div className="flex gap-3 flex-wrap">
              {project.project_url && (
                <a href={project.project_url} target="_blank" rel="noopener noreferrer">
                  <button className="text-xs font-bold px-3 py-2 flex items-center gap-1.5"
                          style={{ border: "1.5px solid #1a1a1a", background: "#FCB832", boxShadow: "2px 2px 0 #1a1a1a" }}>
                    <ExternalLink className="h-3.5 w-3.5" /> Ver proyecto
                  </button>
                </a>
              )}
              {project.github_url && (
                <a href={project.github_url} target="_blank" rel="noopener noreferrer">
                  <button className="text-xs font-bold px-3 py-2"
                          style={{ border: "1.5px solid #1a1a1a", background: "#fff" }}>
                    GitHub
                  </button>
                </a>
              )}
            </div>
          )}
          {project.pitch_video_url && (
            <div>
              <div className="text-xs font-mono text-zinc-400 mb-2 tracking-widest">VIDEO PITCH</div>
              <div className="aspect-video w-full" style={{ border: "2px solid #1a1a1a" }}>
                <iframe src={project.pitch_video_url} className="w-full h-full"
                        allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen />
              </div>
            </div>
          )}
          <div className="flex gap-4 text-sm">
            <div className="flex items-center gap-1.5 text-zinc-500">
              <Star className="h-3.5 w-3.5" /><span>{project.total_votes_received} votos recibidos</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function ProjectCard({ project, onClick }: { project: DBProject; onClick: () => void }) {
  const year = new Date(project.created_at).getFullYear()
  return (
    <button onClick={onClick} className="text-left w-full transition-all"
            style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "3px 3px 0 #1a1a1a", display: "flex", flexDirection: "column" }}>
      <div className="p-4 flex-1">
        <div className="flex items-start justify-between mb-2">
          <div className="text-xs text-zinc-400">{project.community_edition ?? ""} · {year}</div>
          <div className="flex items-center gap-1 text-zinc-400 text-xs shrink-0">
            <Star className="h-3 w-3" />{project.total_votes_received}
          </div>
        </div>
        <h3 className="font-bold text-zinc-900 text-base mb-2 leading-tight">{project.name}</h3>
        <p className="text-zinc-500 text-xs leading-relaxed line-clamp-3">{project.problem_statement}</p>
      </div>
      <div className="px-4 py-2.5 flex items-center justify-between" style={{ borderTop: "1.5px solid #1a1a1a20" }}>
        <span className="text-xs font-bold px-2 py-0.5" style={{ border: "1px solid #1a1a1a30" }}>
          {project.status === "community" ? "Activo en comunidad" : "Archivado"}
        </span>
        <span className="text-xs text-zinc-400">Ver más →</span>
      </div>
    </button>
  )
}

export default function CommunityPage() {
  const router = useRouter()
  const [me, setMe] = useState<{ name: string; score: number } | null>(null)
  const [projects, setProjects] = useState<DBProject[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [filterYear, setFilterYear] = useState("all")
  const [filterEdition, setFilterEdition] = useState("all")
  const [selected, setSelected] = useState<DBProject | null>(null)

  useEffect(() => {
    const db = createClient()
    let cancelled = false

    async function load() {
      const { data: { user: authUser } } = await db.auth.getUser()
      if (authUser) {
        const { data: profile } = await db.from("users").select("name, score").eq("id", authUser.id).maybeSingle()
        if (profile && !cancelled) setMe({ name: profile.name, score: profile.score })
      }
      const { data: ps } = await db.from("projects").select("*").in("status", ["community", "closed"])
        .order("created_at", { ascending: false })
      if (!cancelled) {
        setProjects(ps ?? [])
        setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  const years = useMemo(() => {
    const ys = [...new Set(projects.map(p => new Date(p.created_at).getFullYear().toString()))]
    return ys.sort((a, b) => Number(b) - Number(a))
  }, [projects])

  const editions = useMemo(() => {
    const eds = [...new Set(projects.map(p => p.community_edition).filter(Boolean))] as string[]
    return eds
  }, [projects])

  const filtered = useMemo(() => projects.filter(p => {
    const matchSearch  = search === "" || p.name.toLowerCase().includes(search.toLowerCase())
    const matchYear    = filterYear === "all" || new Date(p.created_at).getFullYear().toString() === filterYear
    const matchEdition = filterEdition === "all" || p.community_edition === filterEdition
    return matchSearch && matchYear && matchEdition
  }), [projects, search, filterYear, filterEdition])

  return (
    <div className="min-h-screen text-zinc-900 font-mono">
      <AppNavBar
        user={me ? ({ name: me.name, score: me.score, agentId: undefined } as any) : null}
        onLogout={async () => { const db = createClient(); await db.auth.signOut(); router.push("/") }}
      />

      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="text-center mb-10">
          <span className="text-xs px-2 py-1 inline-block mb-4" style={{ border: "1.5px solid #1a1a1a30" }}>POST-BOOTCAMP</span>
          <h1 className="text-3xl font-bold mb-3">Proyectos que siguen creciendo</h1>
          <p className="text-zinc-500 text-sm max-w-xl mx-auto leading-relaxed">
            Estos founders decidieron seguir construyendo y compartir su progreso semana a semana.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          {[
            { icon: Rocket,   title: "Construyen en público",    desc: "Cada semana entregan un reporte de lo que hicieron, aprendieron y planean hacer." },
            { icon: BookOpen, title: "El proceso es el producto", desc: "Podés leer cada update semanal y ver cómo evolucionó el proyecto desde el primer día." },
            { icon: Archive,  title: "Archivo histórico",         desc: "Los proyectos cerrados quedan públicos como casos de estudio. Éxitos y fracasos." },
          ].map((item, i) => (
            <div key={i} className="p-4" style={{ border: "1.5px solid #1a1a1a30", background: "#fff" }}>
              <item.icon className="h-5 w-5 text-zinc-400 mb-2" />
              <div className="text-zinc-900 text-sm font-semibold mb-1">{item.title}</div>
              <p className="text-zinc-500 text-xs leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        {!loading && projects.length > 0 && (
          <div className="flex flex-wrap gap-3 mb-6 items-center">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
              <input type="text" placeholder="Buscar por nombre..." value={search} onChange={e => setSearch(e.target.value)}
                     className="w-full pl-8 pr-3 py-2 text-sm font-mono"
                     style={{ border: "1.5px solid #1a1a1a", background: "#fff", outline: "none" }} />
            </div>
            <select value={filterYear} onChange={e => setFilterYear(e.target.value)}
                    className="text-sm font-mono px-3 py-2"
                    style={{ border: "1.5px solid #1a1a1a", background: "#fff", outline: "none" }}>
              <option value="all">Todos los años</option>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <select value={filterEdition} onChange={e => setFilterEdition(e.target.value)}
                    className="text-sm font-mono px-3 py-2"
                    style={{ border: "1.5px solid #1a1a1a", background: "#fff", outline: "none" }}>
              <option value="all">Todas las cohortes</option>
              {editions.map(ed => <option key={ed} value={ed}>{ed}</option>)}
            </select>
            {(search || filterYear !== "all" || filterEdition !== "all") && (
              <button onClick={() => { setSearch(""); setFilterYear("all"); setFilterEdition("all") }}
                      className="text-xs text-zinc-500 hover:text-zinc-900 flex items-center gap-1">
                <X className="h-3 w-3" /> Limpiar
              </button>
            )}
          </div>
        )}

        {loading ? (
          <div className="text-center py-16 text-zinc-400 text-sm animate-pulse">Cargando proyectos...</div>
        ) : projects.length === 0 ? (
          <div className="text-center py-16">
            <Archive className="h-12 w-12 text-zinc-300 mx-auto mb-4" />
            <p className="text-zinc-500 text-sm">Todavía no hay proyectos en la comunidad.</p>
            <p className="text-zinc-400 text-xs mt-2">Cuando termine la primera cohorte, los founders pueden mover sus proyectos acá.</p>
          </div>
        ) : (
          <>
            <div className="text-zinc-500 text-xs mb-4 tracking-widest">
              PROYECTOS ({filtered.length}{filtered.length !== projects.length ? ` de ${projects.length}` : ""})
            </div>
            {filtered.length === 0 ? (
              <div className="text-center py-16 text-zinc-400 text-sm">No se encontraron proyectos con ese filtro.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
                {filtered.map(p => <ProjectCard key={p.id} project={p} onClick={() => setSelected(p)} />)}
              </div>
            )}
          </>
        )}

        <div className="text-center py-8" style={{ borderTop: "1.5px solid #1a1a1a20" }}>
          <p className="text-zinc-500 text-sm mb-4">¿Tenés un proyecto del bootcamp que quiere seguir activo en la comunidad?</p>
          <Link href="/dashboard">
            <button className="text-xs font-bold px-4 py-2"
                    style={{ border: "1.5px solid #1a1a1a", background: "#FCB832", boxShadow: "2px 2px 0 #1a1a1a" }}>
              Ir a mi dashboard
            </button>
          </Link>
        </div>
      </div>

      {selected && <ProjectModal project={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
