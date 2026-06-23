"use server"

import { createClient, createServiceClient } from "@/lib/supabase/server"
import { requireUser, requireSelfOrAdmin } from "@/lib/auth-guards"

const POINTS = {
  WEEKLY_REPORT:     60,
  EARLY_SUBMISSION:  30,
  REPORT_WITH_URL:   20,
  VOTE_CAST:          8,
  VOTES_COMPLETED:   40,
  VOTE_RECEIVED:      5,
  FIVE_STAR_VOTE:    15,
  TEAM_FORMATION:    50,
  AGENT_CHECKIN:      5,
  PERSONALITY_TEST: 100,
  DAILY_LOGIN:        3,
  SOLO_MULTIPLIER:   1.4,
}

function err(e: unknown): string {
  if (e instanceof Error) return e.message
  return String(e)
}

// ── Project ──────────────────────────────────────────────────────────────────

export async function createProject(input: {
  userId: string
  name: string
  problemStatement: string
  solutionIdea?: string
  targetAudience?: string
  projectUrl?: string
}) {
  try { await requireSelfOrAdmin(input.userId) } catch (e) { return { error: err(e), projectId: null } }

  const db = createServiceClient()

  // Need an active edition to attach the project to
  const { data: activeEdition } = await db
    .from("bootcamp_editions").select("id").eq("status", "active").single()
  if (!activeEdition?.id) {
    return { error: "No hay cohorte activa. El admin tiene que activar una cohorte primero.", projectId: null }
  }

  const projectId = crypto.randomUUID()
  const { error: projErr } = await db.from("projects").insert({
    id: projectId,
    user_id: input.userId,
    team_id: null,
    edition_id: activeEdition.id,
    name: input.name,
    problem_statement: input.problemStatement,
    solution_idea: input.solutionIdea || null,
    target_audience: input.targetAudience || null,
    project_url: input.projectUrl || null,
    status: "active",
    is_public: true,
  })
  if (projErr) return { error: projErr.message, projectId: null }

  const { error: userErr } = await db.from("users").update({ project_id: projectId }).eq("id", input.userId)
  if (userErr) return { error: userErr.message, projectId: null }

  return { error: null, projectId }
}

// ── Weekly update ────────────────────────────────────────────────────────────

/**
 * Submits a weekly update AND awards the corresponding points.
 * Idempotent per (project_id, sprint_week) thanks to the UNIQUE constraint.
 */
export async function submitWeeklyUpdate(input: {
  projectId: string
  userId: string
  sprintWeek: number
  building: string
  accomplished: string[]
  nextGoals: string[]
  feedback?: string
  projectUrl?: string
  isEarlySubmission: boolean
  isSoloFounder: boolean
}) {
  try { await requireSelfOrAdmin(input.userId) } catch (e) { return { error: err(e), data: null } }

  const db = await createClient()

  const { data: update, error } = await db.from("weekly_updates").insert({
    project_id:           input.projectId,
    user_id:              input.userId,
    sprint_week:          input.sprintWeek,
    building:             input.building,
    accomplished:         input.accomplished,
    next_goals:           input.nextGoals,
    planned:              [],
    feedback:             input.feedback ?? null,
    project_url:          input.projectUrl ?? null,
    is_early_submission:  input.isEarlySubmission,
    update_count:         1,
    submitted_at:         new Date().toISOString(),
  }).select().single()

  if (error) return { error: error.message, data: null }

  let pts = POINTS.WEEKLY_REPORT
  if (input.isEarlySubmission) pts += POINTS.EARLY_SUBMISSION
  if (input.projectUrl)        pts += POINTS.REPORT_WITH_URL
  if (input.isSoloFounder)     pts = Math.round(pts * POINTS.SOLO_MULTIPLIER)

  await db.rpc("award_points", {
    p_user_id: input.userId,
    p_type: "weekly_report",
    p_amount: pts,
    p_metadata: { project_id: input.projectId, sprint_week: input.sprintWeek },
  })

  return { data: update, error: null }
}

// ── Voting ───────────────────────────────────────────────────────────────────

export async function submitVote(input: {
  voterId: string
  updateId: string
  rating: number
  comment?: string
  sessionId: string
  allAssignedIds: string[]
  completedIds: string[]
}) {
  try { await requireSelfOrAdmin(input.voterId) } catch (e) { return { error: err(e) } }

  const db = await createClient()

  // Insert vote (DB trigger awards points to voter + update owner)
  const { error: voteErr } = await db.from("votes").insert({
    voter_id:  input.voterId,
    update_id: input.updateId,
    rating:    input.rating,
    comment:   input.comment ?? null,
  })
  if (voteErr) return { error: voteErr.message }

  const newCompleted = [...input.completedIds, input.updateId]
  const isCompleted  = newCompleted.length >= input.allAssignedIds.length

  await db.from("voting_sessions").update({
    completed_update_ids: newCompleted,
    is_completed: isCompleted,
  }).eq("id", input.sessionId)

  if (isCompleted) {
    await db.rpc("award_points", {
      p_user_id: input.voterId,
      p_type: "votes_completed",
      p_amount: POINTS.VOTES_COMPLETED,
    })
  }

  return { error: null }
}

export async function createVotingSession(userId: string, editionId: string, sprintWeek: number) {
  try { await requireSelfOrAdmin(userId) } catch (e) { return { data: null, error: err(e) } }

  const db = await createClient()

  const { data: existing } = await db.from("voting_sessions")
    .select("*").eq("user_id", userId).eq("edition_id", editionId).eq("sprint_week", sprintWeek).single()
  if (existing) return { data: existing, error: null }

  const { data: user } = await db.from("users").select("project_id").eq("id", userId).single()

  const { data: updates } = await db.from("weekly_updates")
    .select("id, project_id")
    .neq("project_id", user?.project_id ?? "")
    .eq("sprint_week", sprintWeek)

  const shuffled = (updates ?? []).sort(() => 0.5 - Math.random()).slice(0, 10)

  const { data: session, error } = await db.from("voting_sessions").insert({
    user_id:             userId,
    edition_id:          editionId,
    sprint_week:         sprintWeek,
    assigned_update_ids: shuffled.map(u => u.id),
    completed_update_ids: [],
  }).select().single()

  return { data: session, error: error?.message ?? null }
}

// ── Daily login (called once per day per user) ───────────────────────────────

/**
 * Awards DAILY_LOGIN points and updates streak — but only if last_login !== today.
 * Idempotent: safe to call on every page load.
 */
export async function recordDailyLogin() {
  let me
  try { me = await requireUser() } catch (e) { return { error: err(e), awarded: false } }

  const db = await createClient()
  const today = new Date().toISOString().split("T")[0]

  const { data: profile } = await db.from("users")
    .select("last_login, login_streak").eq("id", me.id).single()
  if (!profile) return { error: "profile not found", awarded: false }

  if (profile.last_login === today) {
    return { error: null, awarded: false }
  }

  // Streak: +1 if yesterday, reset to 1 otherwise
  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0]
  const newStreak = profile.last_login === yesterday ? (profile.login_streak ?? 0) + 1 : 1

  await db.from("users").update({
    last_login: today,
    days_inactive: 0,
    login_streak: newStreak,
  }).eq("id", me.id)

  await db.rpc("award_points", {
    p_user_id: me.id,
    p_type: "daily_login",
    p_amount: POINTS.DAILY_LOGIN,
  })

  return { error: null, awarded: true }
}
