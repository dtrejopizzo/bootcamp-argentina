"use server"

import { createClient, createServiceClient } from "@/lib/supabase/server"
import { requireSelfOrAdmin } from "@/lib/auth-guards"
import { ensureAgentForUser } from "@/app/actions/agents"
import { redirect } from "next/navigation"

/**
 * Upsert called from the onboarding flow. Uses the service role to bypass RLS
 * because new users may not yet have a row that they can update via RLS.
 * Caller must be authenticated AND the profile being upserted must match their auth.uid.
 */
export async function upsertProfile(profile: {
  id: string
  email: string
  username: string
  name?: string
  age?: number
  gender?: string
  phone?: string
  province?: string
  city?: string
  school?: string
  is_solo_founder?: boolean
  onboarding_completed?: boolean
  onboarding_step?: string
}) {
  // Make sure the caller can only upsert their own profile.
  try { await requireSelfOrAdmin(profile.id) }
  catch (e) { return { error: e instanceof Error ? e.message : String(e) } }

  const db = createServiceClient()
  const { error } = await db.from("users").upsert({
    role: "student",
    score: 0,
    level: "EXPLORADOR",
    country: "Argentina",
    joined_at: new Date().toISOString(),
    ...profile,
  })
  if (error) return { error: error.message }

  if (profile.onboarding_completed) {
    try {
      await db.rpc("award_points", { p_user_id: profile.id, p_type: "onboarding_complete", p_amount: 100 })
    } catch {}
    // Assign a personal agent (idempotent — does nothing if one already exists)
    try { await ensureAgentForUser(profile.id) } catch {}
  }

  return { error: null }
}

export async function logout() {
  const db = await createClient()
  await db.auth.signOut()
  redirect("/")
}

export async function updateProfile(userId: string, updates: {
  name?: string
  age?: number
  gender?: "M" | "F"
  phone?: string
  province?: string
  city?: string
  school?: string
  onboarding_step?: "profile" | "role" | "done"
  onboarding_completed?: boolean
  problem_statement?: string
  is_solo_founder?: boolean
}) {
  try { await requireSelfOrAdmin(userId) }
  catch (e) { return { error: e instanceof Error ? e.message : String(e), data: null } }

  const db = await createClient()
  const { data, error } = await db.from("users").update(updates).eq("id", userId).select().single()
  if (error) return { error: error.message, data: null }

  if (updates.onboarding_completed === true) {
    await db.rpc("award_points", { p_user_id: userId, p_type: "onboarding_complete", p_amount: 100 })
    try { await ensureAgentForUser(userId) } catch {}
  }

  return { data, error: null }
}
