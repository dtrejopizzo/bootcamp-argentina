"use server"

import { createClient, createServiceClient } from "@/lib/supabase/server"
import { requireUser } from "@/lib/auth-guards"

const TEAM_MAX = 4

function err(e: unknown) { return e instanceof Error ? e.message : String(e) }

/**
 * Creates a team with the current user as leader and member.
 * If the user already has a team, returns an error.
 */
export async function createTeam(name: string) {
  let me
  try { me = await requireUser() } catch (e) { return { data: null, error: err(e) } }

  const cleanName = name.trim()
  if (!cleanName) return { data: null, error: "El nombre del equipo es obligatorio" }

  const db = createServiceClient()

  // Make sure the user isn't already in a team
  const { data: profile } = await db.from("users").select("team_id, is_solo_founder").eq("id", me.id).single()
  if (profile?.team_id) return { data: null, error: "Ya pertenecés a un equipo" }
  if (profile?.is_solo_founder) return { data: null, error: "Estás registrado como Solo Founder. Cambiá tu modo antes de crear un equipo." }

  // Need an active edition
  const { data: edition } = await db.from("bootcamp_editions").select("id").eq("status", "active").maybeSingle()
  if (!edition?.id) return { data: null, error: "No hay cohorte activa" }

  const teamId = crypto.randomUUID()
  const { error: tErr } = await db.from("teams").insert({
    id: teamId,
    name: cleanName,
    edition_id: edition.id,
    leader_id: me.id,
  })
  if (tErr) return { data: null, error: tErr.message }

  await db.from("team_members").insert({ team_id: teamId, user_id: me.id })
  await db.from("users").update({ team_id: teamId }).eq("id", me.id)

  return { data: { id: teamId, name: cleanName }, error: null }
}

export async function leaveTeam() {
  let me
  try { me = await requireUser() } catch (e) { return { error: err(e) } }
  const db = createServiceClient()

  const { data: profile } = await db.from("users").select("team_id").eq("id", me.id).single()
  if (!profile?.team_id) return { error: "No estás en un equipo" }

  // If leader and there are other members → transfer leadership to oldest member
  const { data: team } = await db.from("teams").select("leader_id").eq("id", profile.team_id).single()
  if (team?.leader_id === me.id) {
    const { data: others } = await db.from("team_members")
      .select("user_id, joined_at").eq("team_id", profile.team_id).neq("user_id", me.id)
      .order("joined_at", { ascending: true })
    if (others && others.length > 0) {
      await db.from("teams").update({ leader_id: others[0].user_id }).eq("id", profile.team_id)
    } else {
      // last member: delete the team entirely
      await db.from("teams").delete().eq("id", profile.team_id)
    }
  }

  await db.from("team_members").delete().eq("team_id", profile.team_id).eq("user_id", me.id)
  await db.from("users").update({ team_id: null }).eq("id", me.id)
  return { error: null }
}

export async function sendTeamInvitation(input: { teamId: string; toEmail?: string; toUserId?: string }) {
  let me
  try { me = await requireUser() } catch (e) { return { error: err(e) } }
  const db = createServiceClient()

  // Caller must be the team leader
  const { data: team } = await db.from("teams").select("leader_id, name").eq("id", input.teamId).single()
  if (!team) return { error: "Equipo no existe" }
  if (team.leader_id !== me.id) return { error: "Solo el líder del equipo puede invitar" }

  // Resolve target user
  let toUserId = input.toUserId ?? null
  if (!toUserId && input.toEmail) {
    const { data: target } = await db.from("users").select("id").eq("email", input.toEmail.trim().toLowerCase()).maybeSingle()
    if (!target) return { error: "No encontramos un pioneer con ese email" }
    toUserId = target.id
  }
  if (!toUserId) return { error: "Especificá un email o usuario" }
  if (toUserId === me.id) return { error: "No podés invitarte a vos mismo" }

  // Check current team size (counting pending invites would be defensive; we count members only here)
  const { count } = await db.from("team_members").select("*", { count: "exact", head: true }).eq("team_id", input.teamId)
  if ((count ?? 0) >= TEAM_MAX) return { error: `El equipo ya tiene el máximo de ${TEAM_MAX} miembros` }

  // Target shouldn't already have a team
  const { data: targetProfile } = await db.from("users").select("team_id, is_solo_founder, name").eq("id", toUserId).single()
  if (targetProfile?.team_id) return { error: "Ese pioneer ya está en un equipo" }
  if (targetProfile?.is_solo_founder) return { error: "Ese pioneer está registrado como Solo Founder" }

  // Upsert invitation: re-send if previously cancelled/rejected
  const { data: existing } = await db.from("team_invitations")
    .select("id, status").eq("team_id", input.teamId).eq("to_user_id", toUserId).maybeSingle()

  if (existing) {
    if (existing.status === "pending")  return { error: "Ya hay una invitación pendiente para este pioneer" }
    if (existing.status === "accepted") return { error: "Ese pioneer ya aceptó una invitación" }
    await db.from("team_invitations").update({
      status: "pending", from_user_id: me.id, responded_at: null,
    }).eq("id", existing.id)
  } else {
    await db.from("team_invitations").insert({
      team_id: input.teamId, from_user_id: me.id, to_user_id: toUserId,
    })
  }

  // Notification for the recipient
  const { data: meProfile } = await db.from("users").select("name").eq("id", me.id).single()
  await db.from("notifications").insert({
    user_id: toUserId,
    type: "team_invitation",
    title: "Te invitaron a un equipo",
    body: `${meProfile?.name ?? "Un pioneer"} te invitó a sumarte al equipo "${team.name}".`,
  })

  return { error: null }
}

export async function respondTeamInvitation(invitationId: string, accept: boolean) {
  let me
  try { me = await requireUser() } catch (e) { return { error: err(e) } }
  const db = createServiceClient()

  const { data: invitation } = await db.from("team_invitations")
    .select("id, team_id, to_user_id, status").eq("id", invitationId).single()
  if (!invitation) return { error: "Invitación no encontrada" }
  if (invitation.to_user_id !== me.id) return { error: "Esta invitación no es tuya" }
  if (invitation.status !== "pending") return { error: "Esta invitación ya fue respondida" }

  if (!accept) {
    await db.from("team_invitations").update({ status: "rejected", responded_at: new Date().toISOString() }).eq("id", invitationId)
    return { error: null }
  }

  // Accept: check the user isn't already in another team
  const { data: profile } = await db.from("users").select("team_id, is_solo_founder").eq("id", me.id).single()
  if (profile?.team_id) return { error: "Ya pertenecés a un equipo" }

  // Check the team still has space
  const { count } = await db.from("team_members").select("*", { count: "exact", head: true }).eq("team_id", invitation.team_id)
  if ((count ?? 0) >= TEAM_MAX) return { error: `El equipo ya tiene el máximo de ${TEAM_MAX} miembros` }

  await db.from("team_invitations").update({ status: "accepted", responded_at: new Date().toISOString() }).eq("id", invitationId)
  await db.from("team_members").insert({ team_id: invitation.team_id, user_id: me.id })
  await db.from("users").update({ team_id: invitation.team_id, is_solo_founder: false }).eq("id", me.id)

  // Auto-cancel any other pending invites I had
  await db.from("team_invitations").update({ status: "cancelled", responded_at: new Date().toISOString() })
    .eq("to_user_id", me.id).eq("status", "pending").neq("id", invitationId)

  // Award team-formation bonus if team just hit 2+ members for the first time
  const newCount = (count ?? 0) + 1
  if (newCount === 2) {
    const { data: team } = await db.from("teams").select("leader_id").eq("id", invitation.team_id).single()
    if (team?.leader_id) {
      await db.rpc("award_points", { p_user_id: team.leader_id, p_type: "team_formation", p_amount: 50 })
      await db.rpc("award_points", { p_user_id: me.id, p_type: "team_formation", p_amount: 50 })
    }
  }

  return { error: null }
}

export async function cancelTeamInvitation(invitationId: string) {
  let me
  try { me = await requireUser() } catch (e) { return { error: err(e) } }
  const db = createServiceClient()
  const { data: inv } = await db.from("team_invitations").select("team_id, status").eq("id", invitationId).single()
  if (!inv) return { error: "Invitación no encontrada" }
  if (inv.status !== "pending") return { error: "Esta invitación ya fue resuelta" }
  const { data: team } = await db.from("teams").select("leader_id").eq("id", inv.team_id).single()
  if (team?.leader_id !== me.id) return { error: "Solo el líder puede cancelar invitaciones" }
  await db.from("team_invitations").update({ status: "cancelled", responded_at: new Date().toISOString() }).eq("id", invitationId)
  return { error: null }
}
