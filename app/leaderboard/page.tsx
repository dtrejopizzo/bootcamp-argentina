"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Globe, Star, Trophy, User, Users } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { getLevel, LEVELS } from "@/lib/auth"
import { AppNavBar } from "@/components/AppNavBar"
import type { DBUser, DBTeam, DBProject, DBAgent } from "@/lib/supabase/types"

type EnrichedUser = DBUser & {
  agent: Pick<DBAgent, "emoji"> | null
  project: Pick<DBProject, "id" | "name" | "problem_statement"> | null
  team: Pick<DBTeam, "id" | "name"> | null
}

const RANK_LABELS = ["🥇", "🥈", "🥉"]

function RankBadge({ rank }: { rank: number }) {
  if (rank <= 3) return <span className="text-lg">{RANK_LABELS[rank - 1]}</span>
  return <span className="text-sm font-bold w-7 text-center text-zinc-400">{rank}</span>
}

function UserRow({ u, rank }: { u: EnrichedUser; rank: number }) {
  return (
    <div className="flex items-center gap-3 p-3"
         style={{ border: "1.5px solid #1a1a1a", background: rank === 1 ? "#FEF3C7" : "#fff", boxShadow: "2px 2px 0 #1a1a1a" }}>
      <div className="w-7 flex justify-center shrink-0"><RankBadge rank={rank} /></div>
      <div className="flex items-center gap-2 flex-1 min-w-0">
        {u.agent && <span className="text-base shrink-0">{u.agent.emoji}</span>}
        <div className="min-w-0">
          <div className="text-zinc-900 text-sm font-semibold truncate">{u.name}</div>
          <div className="text-zinc-500 text-xs flex items-center gap-1.5">
            {u.team ? <><Users className="h-3 w-3" /> {u.team.name}</> : u.is_solo_founder ? <><User className="h-3 w-3" /> Solo Founder ⚡</> : <span>Sin equipo</span>}
            {u.project && <span className="hidden sm:inline">· {u.project.name}</span>}
          </div>
        </div>
      </div>
      <div className="text-right shrink-0">
        <div className="font-bold text-sm text-zinc-900">{u.score.toLocaleString()}</div>
        <span className="text-xs px-1.5 py-0.5" style={{ border: "1px solid #1a1a1a30" }}>{getLevel(u.score)}</span>
      </div>
    </div>
  )
}

export default function LeaderboardPage() {
  const router = useRouter()
  const [me, setMe] = useState<{ name: string; score: number } | null>(null)
  const [users, setUsers] = useState<EnrichedUser[]>([])
  const [teams, setTeams] = useState<{ id: string; name: string; score: number; members: EnrichedUser[]; project: Pick<DBProject, "name"> | null }[]>([])
  const [tab, setTab] = useState<"global" | "solo" | "teams">("global")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const db = createClient()
    let cancelled = false

    async function load() {
      const { data: { user: authUser } } = await db.auth.getUser()
      if (authUser) {
        const { data: profile } = await db.from("users").select("name, score").eq("id", authUser.id).maybeSingle()
        if (profile && !cancelled) setMe({ name: profile.name, score: profile.score })
      }

      const { data: us } = await db.from("users").select("*").eq("role", "student").order("score", { ascending: false })
      if (!us) { setLoading(false); return }

      const userIds    = us.map(u => u.id)
      const projectIds = us.map(u => u.project_id).filter(Boolean) as string[]
      const teamIds    = us.map(u => u.team_id).filter(Boolean) as string[]

      const [{ data: projects }, { data: agents }, { data: teamRows }] = await Promise.all([
        projectIds.length ? db.from("projects").select("id, name, problem_statement").in("id", projectIds) : Promise.resolve({ data: [] as any[] }),
        userIds.length ? db.from("agents").select("user_id, emoji").in("user_id", userIds) : Promise.resolve({ data: [] as any[] }),
        teamIds.length ? db.from("teams").select("id, name, project_id").in("id", teamIds) : Promise.resolve({ data: [] as any[] }),
      ])
      const projectsBy = new Map((projects ?? []).map((p: any) => [p.id, p]))
      const agentsBy   = new Map((agents ?? []).map((a: any) => [a.user_id, a]))
      const teamsBy    = new Map((teamRows ?? []).map((t: any) => [t.id, t]))

      const enriched: EnrichedUser[] = us.map(u => ({
        ...u,
        agent:   agentsBy.get(u.id) ?? null,
        project: u.project_id ? (projectsBy.get(u.project_id) ?? null) : null,
        team:    u.team_id ? (teamsBy.get(u.team_id) ?? null) : null,
      }))
      if (cancelled) return
      setUsers(enriched)

      // Group by team
      const teamMap = new Map<string, { name: string; project_id: string | null; members: EnrichedUser[] }>()
      for (const u of enriched) {
        if (!u.team_id) continue
        const teamInfo = teamsBy.get(u.team_id)
        if (!teamInfo) continue
        if (!teamMap.has(u.team_id)) teamMap.set(u.team_id, { name: teamInfo.name, project_id: teamInfo.project_id, members: [] })
        teamMap.get(u.team_id)!.members.push(u)
      }
      const teamProjectIds = Array.from(teamMap.values()).map(t => t.project_id).filter(Boolean) as string[]
      const { data: tProjects } = teamProjectIds.length
        ? await db.from("projects").select("id, name").in("id", teamProjectIds)
        : { data: [] as any[] }
      const tProjectsBy = new Map((tProjects ?? []).map((p: any) => [p.id, p]))
      const teamArray = Array.from(teamMap.entries()).map(([id, t]) => ({
        id, name: t.name,
        score: t.members.reduce((s, m) => s + m.score, 0),
        members: t.members,
        project: t.project_id ? (tProjectsBy.get(t.project_id) ?? null) : null,
      })).sort((a, b) => b.score - a.score)
      if (!cancelled) {
        setTeams(teamArray)
        setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  const totalScore = users.reduce((s, u) => s + u.score, 0)
  const solo = users.filter(u => u.is_solo_founder)

  return (
    <div className="min-h-screen text-zinc-900 font-mono">
      <AppNavBar
        user={me ? ({ name: me.name, score: me.score, agentId: undefined } as any) : null}
        onLogout={async () => { const db = createClient(); await db.auth.signOut(); router.push("/") }}
      />

      <div className="container mx-auto px-4 py-6 max-w-4xl">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: "PIONEERS", value: users.length, icon: User },
            { label: "EQUIPOS", value: teams.length, icon: Users },
            { label: "SCORE TOTAL", value: totalScore.toLocaleString(), icon: Trophy },
            { label: "SOLO FOUNDERS", value: solo.length, icon: Star },
          ].map((s, i) => (
            <div key={i} className="text-center p-3" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "3px 3px 0 #1a1a1a" }}>
              <s.icon className="h-4 w-4 text-zinc-400 mx-auto mb-1.5" />
              <div className="text-zinc-900 font-bold text-lg">{s.value}</div>
              <div className="text-zinc-500 text-xs">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 mb-6">
          {(["global", "solo", "teams"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className="text-xs font-bold py-2"
                    style={{ border: "1.5px solid #1a1a1a", background: tab === t ? "#FCB832" : "#fff", boxShadow: tab === t ? "2px 2px 0 #1a1a1a" : "none" }}>
              {t === "global" ? "GLOBAL" : t === "solo" ? "SOLO FOUNDERS" : "EQUIPOS"}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-16 text-zinc-400 text-sm animate-pulse">Cargando ranking...</div>
        ) : (
          <>
            {tab === "global" && (
              <>
                {users.length === 0 ? (
                  <div className="text-center py-16 text-zinc-500 text-sm">Aún no hay pioneers que rankear</div>
                ) : (
                  <div className="space-y-2">
                    <div className="p-3" style={{ border: "1.5px solid #1a1a1a", background: "#fff", boxShadow: "2px 2px 0 #1a1a1a" }}>
                      <p className="text-zinc-500 text-xs text-center">Ranking global combinando solo founders (con multiplicador x1.4) y miembros de equipos</p>
                    </div>
                    {users.map((u, i) => <UserRow key={u.id} u={u} rank={i + 1} />)}
                  </div>
                )}
              </>
            )}
            {tab === "solo" && (
              <>
                {solo.length === 0 ? (
                  <div className="text-center py-16 text-zinc-500 text-sm">Aún no hay solo founders</div>
                ) : (
                  <div className="space-y-2">
                    {solo.map((u, i) => <UserRow key={u.id} u={u} rank={i + 1} />)}
                    <div className="p-3 mt-2 text-center" style={{ border: "1.5px solid #1a1a1a", background: "#fff" }}>
                      <p className="text-zinc-500 text-xs">⚡ Solo Founders tienen multiplicador x1.4 en puntos de proyecto</p>
                    </div>
                  </div>
                )}
              </>
            )}
            {tab === "teams" && (
              <>
                {teams.length === 0 ? (
                  <div className="text-center py-16 text-zinc-500 text-sm">Todavía no hay equipos formados</div>
                ) : (
                  <div className="space-y-3">
                    {teams.map((team, i) => (
                      <div key={team.id} style={{ border: "1.5px solid #1a1a1a", background: i === 0 ? "#FEF3C7" : "#fff", boxShadow: "2px 2px 0 #1a1a1a" }}>
                        <div className="flex items-center gap-3 p-3">
                          <div className="w-7 flex justify-center shrink-0"><RankBadge rank={i + 1} /></div>
                          <div className="flex-1 min-w-0">
                            <div className="text-zinc-900 font-semibold text-sm">{team.name}</div>
                            {team.project && <div className="text-zinc-500 text-xs">{team.project.name}</div>}
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-bold text-sm text-zinc-900">{team.score.toLocaleString()}</div>
                            <div className="text-zinc-400 text-xs">score total</div>
                          </div>
                        </div>
                        <div className="px-3 pb-3 pt-2 grid grid-cols-2 sm:grid-cols-4 gap-2" style={{ borderTop: "1px solid #1a1a1a20" }}>
                          {team.members.map(m => (
                            <div key={m.id} className="text-center p-1.5" style={{ border: "1px solid #1a1a1a20", background: "#fff" }}>
                              {m.agent && <div className="text-base mb-0.5">{m.agent.emoji}</div>}
                              <div className="text-zinc-600 text-xs font-semibold">{m.name.split(" ")[0]}</div>
                              <div className="text-zinc-900 text-xs font-bold">{m.score.toLocaleString()}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}

        <div className="mt-6 p-4" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "3px 3px 0 #1a1a1a" }}>
          <div className="text-zinc-900 text-sm flex items-center gap-2 mb-3 font-bold"><Trophy className="h-4 w-4" /> NIVELES</div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            {LEVELS.map(l => (
              <div key={l.name} className="text-center p-2.5" style={{ border: "1.5px solid #1a1a1a20" }}>
                <div className="text-zinc-900 font-bold text-xs">{l.name}</div>
                <div className="text-zinc-500 text-xs mt-0.5">{l.min.toLocaleString()}+ pts</div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-center mt-6">
          <Link href="/community">
            <button className="text-xs font-bold px-4 py-2 inline-flex items-center gap-2"
                    style={{ border: "1.5px solid #1a1a1a", background: "#fff", boxShadow: "2px 2px 0 #1a1a1a" }}>
              <Globe className="h-4 w-4" /> Ver proyectos de la comunidad
            </button>
          </Link>
        </div>
      </div>
    </div>
  )
}
