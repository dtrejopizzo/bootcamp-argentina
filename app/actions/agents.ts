"use server"

import { createClient, createServiceClient } from "@/lib/supabase/server"
import { requireUser, requireSelfOrAdmin } from "@/lib/auth-guards"
import { pickRandomAgent, defaultWeeklyFocus } from "@/lib/agents-data"

function err(e: unknown) { return e instanceof Error ? e.message : String(e) }

/**
 * Idempotent: if the user already has an agent, returns it. Otherwise creates one.
 * Uses the service role to bypass RLS during onboarding.
 */
export async function ensureAgentForUser(userId: string) {
  try { await requireSelfOrAdmin(userId) } catch (e) { return { data: null, error: err(e) } }

  const db = createServiceClient()

  const { data: existing } = await db.from("agents").select("*").eq("user_id", userId).maybeSingle()
  if (existing) return { data: existing, error: null }

  // Get current week so the welcome focus matches the bootcamp state
  const { data: edition } = await db.from("bootcamp_editions").select("current_week").eq("status", "active").maybeSingle()
  const week = edition?.current_week ?? 1

  const choice = pickRandomAgent()
  const fullName = `${choice.animal} ${choice.color}`

  const { data: agent, error } = await db.from("agents").insert({
    user_id: userId,
    animal: choice.animal,
    color: choice.color,
    name: fullName,
    emoji: choice.emoji,
    weekly_focus: defaultWeeklyFocus(week),
    last_checkin: new Date().toISOString(),
  }).select().single()

  if (error || !agent) return { data: null, error: error?.message ?? "could not create agent" }

  // Link agent to user profile
  await db.from("users").update({ agent_id: agent.id }).eq("id", userId)

  // Welcome message
  const { data: profile } = await db.from("users").select("name").eq("id", userId).single()
  const firstName = (profile?.name ?? "Pioneer").split(" ")[0]
  await db.from("agent_messages").insert({
    agent_id: agent.id,
    role: "agent",
    type: "checkin",
    content: `¡Hola ${firstName}! ${choice.emoji} Soy ${fullName}, tu agente personal en este bootcamp. Voy a estar acá toda la cohorte para ayudarte a sumar puntos, no perder deadlines y pensar tu proyecto. Cuando tengas dudas, escribime acá. Esta semana el foco es: ${defaultWeeklyFocus(week)}`,
  })

  return { data: agent, error: null }
}

export async function getMyAgent() {
  let me
  try { me = await requireUser() } catch { return { data: null, error: null } }
  const db = await createClient()
  const { data } = await db.from("agents").select("*").eq("user_id", me.id).maybeSingle()
  return { data, error: null }
}

export async function getAgentMessages(agentId: string) {
  const db = await createClient()
  const { data, error } = await db.from("agent_messages")
    .select("*").eq("agent_id", agentId).order("created_at", { ascending: true })
  return { data: data ?? [], error: error?.message ?? null }
}

export async function updateWeeklyFocus(userId: string, focus: string) {
  try { await requireSelfOrAdmin(userId) } catch (e) { return { error: err(e) } }
  const db = createServiceClient()
  const { data: agent } = await db.from("agents").select("id").eq("user_id", userId).single()
  if (!agent) return { error: "no agent" }
  const { error } = await db.from("agents").update({ weekly_focus: focus }).eq("id", agent.id)
  return { error: error?.message ?? null }
}
