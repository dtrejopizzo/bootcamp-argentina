"use client"

import { useEffect, useState } from "react"
import { Send } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { DBUser, DBProject, DBAgent, DBTeam } from "@/lib/supabase/types"

const PURPLE = "#B388FF"
const BLUE = "#4CC9F0"

type Peer = DBUser & {
  project: Pick<DBProject, "id" | "name" | "problem_statement"> | null
  agent: Pick<DBAgent, "emoji"> | null
  team: Pick<DBTeam, "id" | "name"> | null
}

export function ComunidadDashTab({
  currentUserId,
  onMessage,
}: {
  currentUserId: string
  onMessage: (peerId: string) => void
}) {
  const [peers, setPeers] = useState<Peer[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const db = createClient()
    let cancelled = false

    async function load() {
      // All other students
      const { data: users } = await db.from("users").select("*")
        .eq("role", "student").neq("id", currentUserId).order("score", { ascending: false })
      if (cancelled || !users) { setLoading(false); return }

      const userIds    = users.map(u => u.id)
      const projectIds = users.map(u => u.project_id).filter(Boolean) as string[]
      const teamIds    = users.map(u => u.team_id).filter(Boolean) as string[]

      const [{ data: projects }, { data: agents }, { data: teams }] = await Promise.all([
        projectIds.length
          ? db.from("projects").select("id, name, problem_statement").in("id", projectIds)
          : Promise.resolve({ data: [] as any[] }),
        userIds.length
          ? db.from("agents").select("user_id, emoji").in("user_id", userIds)
          : Promise.resolve({ data: [] as any[] }),
        teamIds.length
          ? db.from("teams").select("id, name").in("id", teamIds)
          : Promise.resolve({ data: [] as any[] }),
      ])

      const projectsBy = new Map((projects ?? []).map((p: any) => [p.id, p]))
      const agentsBy   = new Map((agents ?? []).map((a: any) => [a.user_id, a]))
      const teamsBy    = new Map((teams ?? []).map((t: any) => [t.id, t]))

      const enriched: Peer[] = users.map(u => ({
        ...u,
        project: u.project_id ? (projectsBy.get(u.project_id) ?? null) : null,
        agent:   agentsBy.get(u.id) ?? null,
        team:    u.team_id ? (teamsBy.get(u.team_id) ?? null) : null,
      }))

      if (!cancelled) {
        setPeers(enriched)
        setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [currentUserId])

  if (loading) {
    return <div className="h-full flex items-center justify-center text-zinc-400 text-sm font-mono animate-pulse">Cargando comunidad...</div>
  }

  return (
    <div className="overflow-y-auto h-full pr-1">
      {peers.length === 0 ? (
        <div className="text-center p-8" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <p className="text-zinc-500 text-sm">Todavía no hay otros pioneers.</p>
          <p className="text-zinc-400 text-xs mt-1">Cuando se sumen más, los vas a ver acá.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
          {peers.map(u => (
            <div key={u.id} style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "3px 3px 0 #1a1a1a" }}>
              <div className="p-3" style={{ borderBottom: "1.5px solid #1a1a1a20", background: PURPLE + "15" }}>
                <div className="flex items-center gap-2">
                  <span className="text-xl">{u.agent?.emoji ?? "👤"}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-zinc-900 text-sm font-semibold truncate">{u.name}</div>
                    <div className="text-zinc-400 text-xs">{u.team ? `Equipo: ${u.team.name}` : u.is_solo_founder ? "Solo Founder" : "Sin equipo"}</div>
                  </div>
                  <span className="font-bold text-xs text-zinc-700 shrink-0">{u.score.toLocaleString()}</span>
                </div>
              </div>
              {u.project ? (
                <div className="p-3">
                  <div className="text-zinc-900 text-xs font-bold mb-1">{u.project.name}</div>
                  <p className="text-zinc-500 text-xs leading-relaxed line-clamp-2">{u.project.problem_statement}</p>
                  <div className="flex items-center justify-end mt-2">
                    <button
                      onClick={() => onMessage(u.id)}
                      className="text-xs px-2 py-1 flex items-center gap-1 font-bold"
                      style={{ border: "1.5px solid #1a1a1a", background: BLUE + "30" }}
                    >
                      <Send className="h-2.5 w-2.5" /> Mensaje
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3 flex items-center justify-between">
                  <span className="text-zinc-400 text-xs">Aún sin proyecto</span>
                  <button
                    onClick={() => onMessage(u.id)}
                    className="text-xs px-2 py-1 flex items-center gap-1 font-bold"
                    style={{ border: "1.5px solid #1a1a1a", background: BLUE + "30" }}
                  >
                    <Send className="h-2.5 w-2.5" /> Mensaje
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
