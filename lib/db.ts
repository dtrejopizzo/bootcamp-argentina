/**
 * lib/db.ts
 * Supabase-backed data access layer.
 * Drop-in replacement for the in-memory services in lib/auth.ts.
 * All functions are async and run on the server (Server Components / Server Actions).
 */

import { createClient } from "@/lib/supabase/server"
import type { DBUser, DBBootcampEdition, DBAgent, DBAgentMessage, DBClass, DBProject, DBTeam, DBWeeklyUpdate } from "@/lib/supabase/types"

// ── Re-export types that pages use ───────────────────────────────────────────
export type { DBUser as User, DBBootcampEdition as BootcampEdition, DBAgent as Agent, DBAgentMessage as AgentMessage, DBClass as Class, DBProject as Project, DBTeam as Team, DBWeeklyUpdate as WeeklyUpdate }

// ── Auth ──────────────────────────────────────────────────────────────────────
export async function getCurrentUser(): Promise<DBUser | null> {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) return null
  const { data } = await db.from("users").select("*").eq("id", user.id).single()
  return data ?? null
}

export async function getUsers(): Promise<DBUser[]> {
  const db = await createClient()
  const { data } = await db.from("users").select("*").eq("role", "student").order("score", { ascending: false })
  return data ?? []
}

export async function getUserById(id: string): Promise<DBUser | null> {
  const db = await createClient()
  const { data } = await db.from("users").select("*").eq("id", id).single()
  return data ?? null
}

// ── Bootcamp Edition ──────────────────────────────────────────────────────────
export async function getActiveEdition(): Promise<DBBootcampEdition | null> {
  const db = await createClient()
  const { data } = await db.from("bootcamp_editions").select("*").eq("status", "active").single()
  return data ?? null
}

// ── Teams ─────────────────────────────────────────────────────────────────────
export async function getTeams(): Promise<DBTeam[]> {
  const db = await createClient()
  const { data } = await db.from("teams").select("*")
  return data ?? []
}

export async function getTeam(teamId: string): Promise<DBTeam | null> {
  const db = await createClient()
  const { data } = await db.from("teams").select("*").eq("id", teamId).single()
  return data ?? null
}

export async function getTeamMembers(teamId: string): Promise<DBUser[]> {
  const db = await createClient()
  const { data } = await db.from("team_members").select("user_id").eq("team_id", teamId)
  if (!data) return []
  const ids = data.map(r => r.user_id)
  const { data: users } = await db.from("users").select("*").in("id", ids)
  return users ?? []
}

export async function getTeamScore(teamId: string): Promise<number> {
  const members = await getTeamMembers(teamId)
  return members.reduce((sum, u) => sum + u.score, 0)
}

// ── Projects ──────────────────────────────────────────────────────────────────
export async function getProject(projectId: string): Promise<DBProject | null> {
  const db = await createClient()
  const { data } = await db.from("projects").select("*").eq("id", projectId).single()
  return data ?? null
}

export async function getProjectByUser(userId: string): Promise<DBProject | null> {
  const db = await createClient()
  const { data } = await db.from("projects").select("*").eq("user_id", userId).single()
  return data ?? null
}

export async function getProjectByTeam(teamId: string): Promise<DBProject | null> {
  const db = await createClient()
  const { data } = await db.from("projects").select("*").eq("team_id", teamId).single()
  return data ?? null
}

export async function getEditionProjects(editionId: string): Promise<DBProject[]> {
  const db = await createClient()
  const { data } = await db.from("projects").select("*")
    .eq("edition_id", editionId).neq("status", "community")
  return data ?? []
}

export async function getCommunityProjects(): Promise<DBProject[]> {
  const db = await createClient()
  const { data } = await db.from("projects").select("*").eq("status", "community")
  return data ?? []
}

// ── Weekly Updates ────────────────────────────────────────────────────────────
export async function getWeeklyUpdates(projectId: string): Promise<DBWeeklyUpdate[]> {
  const db = await createClient()
  const { data } = await db.from("weekly_updates").select("*")
    .eq("project_id", projectId).order("sprint_week", { ascending: false })
  return data ?? []
}

// ── Agents ────────────────────────────────────────────────────────────────────
export async function getAgentByUser(userId: string): Promise<DBAgent | null> {
  const db = await createClient()
  const { data } = await db.from("agents").select("*").eq("user_id", userId).single()
  return data ?? null
}

export async function getAgentMessages(agentId: string): Promise<DBAgentMessage[]> {
  const db = await createClient()
  const { data } = await db.from("agent_messages").select("*")
    .eq("agent_id", agentId).order("created_at", { ascending: true })
  return data ?? []
}

// ── Classes ───────────────────────────────────────────────────────────────────
export async function getClasses(editionId?: string): Promise<DBClass[]> {
  const db = await createClient()
  let q = db.from("classes").select("*").order("week", { ascending: true })
  if (editionId) q = q.eq("edition_id", editionId)
  const { data } = await q
  return data ?? []
}

export async function getClass(id: string): Promise<DBClass | null> {
  const db = await createClient()
  const { data } = await db.from("classes").select("*").eq("id", id).single()
  return data ?? null
}

// ── Leaderboard ───────────────────────────────────────────────────────────────
export async function getLeaderboard(): Promise<DBUser[]> {
  const db = await createClient()
  const { data } = await db.from("users")
    .select("*").eq("role", "student").order("score", { ascending: false })
  return data ?? []
}

// ── Notifications ─────────────────────────────────────────────────────────────
export async function getNotifications(userId: string) {
  const db = await createClient()
  const { data } = await db.from("notifications")
    .select("*").eq("user_id", userId).eq("read", false)
    .order("created_at", { ascending: false })
  return data ?? []
}

// ── Score events ──────────────────────────────────────────────────────────────
export async function getScoreHistory(userId: string) {
  const db = await createClient()
  const { data } = await db.from("score_events")
    .select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(50)
  return data ?? []
}
