"use client"

import { useCallback, useEffect, useState } from "react"
import { CheckCircle, LogOut, Send, UserPlus, Users, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { getLevel } from "@/lib/auth"
import type { DBTeam, DBUser, DBTeamInvitation, DBAgent } from "@/lib/supabase/types"

const PINK = "#F72585"
const TEAL = "#06D6A0"
const YELLOW = "#FCB832"

type MemberWithAgent = DBUser & { agent?: DBAgent | null }
type IncomingInvitation = DBTeamInvitation & { team_name: string; from_name: string }

export function EquipoTab({ user }: { user: { id: string; teamId?: string; isSoloFounder: boolean } }) {
  const [team, setTeam]                 = useState<DBTeam | null>(null)
  const [members, setMembers]           = useState<MemberWithAgent[]>([])
  const [invitations, setInvitations]   = useState<IncomingInvitation[]>([])
  const [outgoing, setOutgoing]         = useState<DBTeamInvitation[]>([])
  const [loading, setLoading]           = useState(true)

  // create / invite UI state
  const [showCreate, setShowCreate] = useState(false)
  const [createName, setCreateName] = useState("")
  const [createBusy, setCreateBusy] = useState(false)
  const [createErr, setCreateErr]   = useState("")

  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteBusy,  setInviteBusy]  = useState(false)
  const [inviteMsg,   setInviteMsg]   = useState<{ kind: "ok" | "err"; text: string } | null>(null)

  const reload = useCallback(async () => {
    const db = createClient()
    setLoading(true)

    // Refresh own team_id
    const { data: profile } = await db.from("users").select("team_id, is_solo_founder").eq("id", user.id).single()
    const tid = profile?.team_id ?? null

    if (tid) {
      const { data: t } = await db.from("teams").select("*").eq("id", tid).single()
      setTeam(t ?? null)

      const { data: tm } = await db.from("team_members").select("user_id").eq("team_id", tid)
      const ids = (tm ?? []).map(r => r.user_id)
      if (ids.length > 0) {
        const { data: us } = await db.from("users").select("*").in("id", ids)
        const { data: ag } = await db.from("agents").select("*").in("user_id", ids)
        const byUser = new Map((ag ?? []).map(a => [a.user_id, a]))
        setMembers((us ?? []).map(u => ({ ...u, agent: byUser.get(u.id) ?? null })))
      } else {
        setMembers([])
      }

      // Outgoing invitations the leader can cancel
      const { data: out } = await db.from("team_invitations").select("*").eq("team_id", tid).eq("status", "pending")
      setOutgoing(out ?? [])
    } else {
      setTeam(null)
      setMembers([])
      setOutgoing([])
    }

    // Pending invitations FOR me
    const { data: incRaw } = await db.from("team_invitations")
      .select("*").eq("to_user_id", user.id).eq("status", "pending")
    const incoming = incRaw ?? []
    if (incoming.length > 0) {
      const teamIds = [...new Set(incoming.map(i => i.team_id))]
      const fromIds = [...new Set(incoming.map(i => i.from_user_id))]
      const { data: ts } = await db.from("teams").select("id, name").in("id", teamIds)
      const { data: us } = await db.from("users").select("id, name").in("id", fromIds)
      const teamName = new Map((ts ?? []).map(t => [t.id, t.name]))
      const fromName = new Map((us ?? []).map(u => [u.id, u.name]))
      setInvitations(incoming.map(i => ({
        ...i,
        team_name: teamName.get(i.team_id) ?? "Equipo",
        from_name: fromName.get(i.from_user_id) ?? "Un pioneer",
      })))
    } else {
      setInvitations([])
    }

    setLoading(false)
  }, [user.id])

  useEffect(() => { reload() }, [reload])

  // Realtime: refresh when an invitation lands or changes
  useEffect(() => {
    const db = createClient()
    const ch = db.channel(`invitations-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "team_invitations" }, () => reload())
      .subscribe()
    return () => { db.removeChannel(ch) }
  }, [user.id, reload])

  const handleCreate = async () => {
    setCreateErr("")
    setCreateBusy(true)
    const { createTeam } = await import("@/app/actions/teams")
    const result = await createTeam(createName)
    setCreateBusy(false)
    if (result.error) { setCreateErr(result.error); return }
    setShowCreate(false)
    setCreateName("")
    await reload()
  }

  const handleInvite = async () => {
    if (!team) return
    setInviteMsg(null)
    setInviteBusy(true)
    const { sendTeamInvitation } = await import("@/app/actions/teams")
    const result = await sendTeamInvitation({ teamId: team.id, toEmail: inviteEmail })
    setInviteBusy(false)
    if (result.error) { setInviteMsg({ kind: "err", text: result.error }); return }
    setInviteMsg({ kind: "ok", text: `Invitación enviada a ${inviteEmail}` })
    setInviteEmail("")
    await reload()
  }

  const handleRespond = async (invitationId: string, accept: boolean) => {
    const { respondTeamInvitation } = await import("@/app/actions/teams")
    const result = await respondTeamInvitation(invitationId, accept)
    if (result.error) { alert(result.error); return }
    await reload()
  }

  const handleCancelOutgoing = async (invitationId: string) => {
    const { cancelTeamInvitation } = await import("@/app/actions/teams")
    await cancelTeamInvitation(invitationId)
    await reload()
  }

  const handleLeave = async () => {
    if (!confirm("¿Seguro que querés salir del equipo?")) return
    const { leaveTeam } = await import("@/app/actions/teams")
    const result = await leaveTeam()
    if (result.error) { alert(result.error); return }
    await reload()
  }

  if (loading) {
    return <div className="h-full flex items-center justify-center text-zinc-400 text-sm font-mono animate-pulse">Cargando equipo...</div>
  }

  return (
    <div className="space-y-4 overflow-y-auto h-full pr-1">
      {/* Incoming invitations */}
      {invitations.map(inv => (
        <div key={inv.id} style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <div className="p-3" style={{ borderBottom: "1.5px solid #1a1a1a", background: PINK + "20" }}>
            <span className="text-xs font-bold tracking-widest" style={{ color: PINK }}>INVITACIÓN RECIBIDA</span>
          </div>
          <div className="p-4">
            <p className="text-zinc-700 text-sm mb-3">
              <strong>{inv.from_name}</strong> te invitó a sumarte al equipo <strong>{inv.team_name}</strong>.
            </p>
            <div className="flex gap-2">
              <button onClick={() => handleRespond(inv.id, true)}
                      className="text-xs font-bold px-4 py-2"
                      style={{ border: "1.5px solid #1a1a1a", background: TEAL, boxShadow: "2px 2px 0 #1a1a1a" }}>
                Aceptar invitación
              </button>
              <button onClick={() => handleRespond(inv.id, false)}
                      className="text-xs font-bold px-4 py-2"
                      style={{ border: "1.5px solid #1a1a1a", background: "transparent" }}>
                Rechazar
              </button>
            </div>
          </div>
        </div>
      ))}

      {/* My team */}
      {team ? (
        <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <div className="p-3 flex items-center justify-between" style={{ borderBottom: "1.5px solid #1a1a1a", background: PINK + "20" }}>
            <span className="text-xs font-bold tracking-widest text-zinc-700">MI EQUIPO</span>
            <button onClick={handleLeave} className="text-xs font-bold px-2 py-1 flex items-center gap-1"
                    style={{ border: "1.5px solid #1a1a1a" }}>
              <LogOut className="h-3 w-3" /> SALIR
            </button>
          </div>
          <div className="p-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 flex items-center justify-center font-bold text-lg"
                   style={{ border: "2px solid #1a1a1a", background: PINK }}>
                {team.name[0]}
              </div>
              <div>
                <div className="font-bold text-zinc-900">{team.name}</div>
                <div className="text-zinc-500 text-xs">{members.length} miembro{members.length !== 1 ? "s" : ""}</div>
              </div>
            </div>
            <div className="space-y-2">
              {members.map(m => (
                <div key={m.id} className="flex items-center gap-3 p-2.5"
                     style={{ border: "1.5px solid #1a1a1a15", background: "#fafafa" }}>
                  <span className="text-lg">{m.agent?.emoji ?? "👤"}</span>
                  <div className="flex-1">
                    <div className="text-zinc-900 text-xs font-semibold">{m.name}</div>
                    <div className="text-zinc-400 text-xs">{getLevel(m.score)} · {m.score.toLocaleString()} pts</div>
                  </div>
                  {m.id === team.leader_id && (
                    <span className="text-xs font-bold px-1.5 py-0.5"
                          style={{ background: YELLOW, border: "1px solid #1a1a1a" }}>LÍDER</span>
                  )}
                </div>
              ))}
            </div>

            {/* Invite — only leader sees it */}
            {team.leader_id === user.id && members.length < 4 && (
              <div className="mt-5" style={{ borderTop: "1.5px solid #1a1a1a15", paddingTop: "16px" }}>
                <div className="flex items-center gap-2 mb-2">
                  <UserPlus className="h-4 w-4" style={{ color: PINK }} />
                  <span className="text-xs font-bold tracking-widest text-zinc-700">INVITAR PIONEER</span>
                </div>
                <p className="text-zinc-500 text-xs mb-2">El equipo es de {members.length}/4. Invitá por email.</p>
                <div className="flex gap-2">
                  <input value={inviteEmail} onChange={e => setInviteEmail(e.target.value)}
                         placeholder="email@dominio.com"
                         className="flex-1 text-xs px-3 py-2 font-mono"
                         style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }} />
                  <button onClick={handleInvite} disabled={!inviteEmail || inviteBusy}
                          className="text-xs font-bold px-3 py-2 flex items-center gap-1"
                          style={{ border: "1.5px solid #1a1a1a", background: YELLOW, boxShadow: "2px 2px 0 #1a1a1a" }}>
                    <Send className="h-3 w-3" /> {inviteBusy ? "..." : "Invitar"}
                  </button>
                </div>
                {inviteMsg && (
                  <div className={`mt-2 flex items-center gap-2 p-2 text-xs ${inviteMsg.kind === "ok" ? "text-emerald-700" : "text-red-600"}`}
                       style={{ border: `1.5px solid ${inviteMsg.kind === "ok" ? "#06D6A0" : "#ef4444"}40`, background: inviteMsg.kind === "ok" ? TEAL + "10" : "#FEE2E2" }}>
                    {inviteMsg.kind === "ok" && <CheckCircle className="h-3.5 w-3.5" />}
                    <span>{inviteMsg.text}</span>
                  </div>
                )}
              </div>
            )}

            {/* Outgoing pending */}
            {team.leader_id === user.id && outgoing.length > 0 && (
              <div className="mt-4">
                <div className="text-xs font-bold tracking-widest text-zinc-500 mb-2">INVITACIONES PENDIENTES</div>
                {outgoing.map(o => (
                  <div key={o.id} className="flex items-center justify-between p-2 text-xs mb-1.5"
                       style={{ border: "1px solid #1a1a1a15", background: "#fafafa" }}>
                    <span className="text-zinc-500">Pendiente · enviada {new Date(o.created_at).toLocaleDateString("es-AR")}</span>
                    <button onClick={() => handleCancelOutgoing(o.id)} className="text-xs font-bold px-2 py-0.5"
                            style={{ border: "1px solid #1a1a1a30" }}>Cancelar</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : !user.isSoloFounder ? (
        <>
          {/* Create team */}
          {showCreate ? (
            <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
              <div className="p-3 flex items-center justify-between" style={{ borderBottom: "1.5px solid #1a1a1a", background: PINK + "20" }}>
                <span className="text-xs font-bold tracking-widest text-zinc-700">CREAR EQUIPO</span>
                <button onClick={() => setShowCreate(false)} className="p-1" style={{ border: "1.5px solid #1a1a1a" }}>
                  <X className="h-3 w-3" />
                </button>
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <label className="text-xs font-bold tracking-widest text-zinc-600 block mb-1">NOMBRE DEL EQUIPO *</label>
                  <input value={createName} onChange={e => setCreateName(e.target.value)}
                         placeholder="Ej: Tierra Futura"
                         className="w-full text-sm px-3 py-2 font-mono"
                         style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }} />
                </div>
                {createErr && <div className="text-red-600 text-xs p-2" style={{ border: "1.5px solid #ef4444" }}>{createErr}</div>}
                <button onClick={handleCreate} disabled={createBusy || !createName.trim()}
                        className="w-full text-xs font-bold py-2"
                        style={{ border: "1.5px solid #1a1a1a", background: YELLOW, boxShadow: "2px 2px 0 #1a1a1a" }}>
                  {createBusy ? "CREANDO..." : "CREAR EQUIPO"}
                </button>
              </div>
            </div>
          ) : (
            <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
              <div className="p-3 flex items-center gap-2" style={{ borderBottom: "1.5px solid #1a1a1a" }}>
                <Users className="h-4 w-4" style={{ color: PINK }} />
                <span className="text-xs font-bold tracking-widest text-zinc-700">SUMATE A UN EQUIPO O CREÁ EL TUYO</span>
              </div>
              <div className="p-4">
                <p className="text-zinc-500 text-xs mb-3">
                  Los equipos son de 2 a 4 personas. Como líder, podés invitar a otros pioneers por email.
                  También podés esperar a que alguien te invite.
                </p>
                <div className="grid grid-cols-3 gap-3 text-center mb-4">
                  {[
                    { n: "2", label: "mínimo" },
                    { n: "4", label: "máximo" },
                    { n: "+50", label: "pts al armar equipo" },
                  ].map((s, i) => (
                    <div key={i} className="p-3" style={{ border: "1.5px solid #1a1a1a15", background: "#fafafa" }}>
                      <div className="font-bold text-zinc-900 text-lg">{s.n}</div>
                      <div className="text-zinc-500 text-xs">{s.label}</div>
                    </div>
                  ))}
                </div>
                <button onClick={() => setShowCreate(true)} className="w-full text-xs font-bold py-2"
                        style={{ border: "1.5px solid #1a1a1a", background: YELLOW, boxShadow: "2px 2px 0 #1a1a1a" }}>
                  CREAR EQUIPO
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="text-center p-6" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <p className="text-zinc-700 text-sm mb-1">Estás registrado como <strong>Solo Founder</strong></p>
          <p className="text-zinc-500 text-xs">Si querés sumarte a un equipo, primero cambiá tu modo desde Configuración (próximamente) o pedile a un líder de equipo que te invite.</p>
        </div>
      )}
    </div>
  )
}
