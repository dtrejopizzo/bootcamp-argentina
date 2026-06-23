"use server"

import { createServiceClient } from "@/lib/supabase/server"
import { requireAdmin } from "@/lib/auth-guards"
import type { DBClass, DBBootcampEdition } from "@/lib/supabase/types"

function err(e: unknown): string {
  if (e instanceof Error) return e.message
  return String(e)
}

// ── Edition / Cohort CRUD ───────────────────────────────────────────────────

export async function createEdition(input: {
  name: string
  edition_number: number
  start_date: string
  description?: string
}) {
  try { await requireAdmin() } catch (e) { return { data: null, error: err(e) } }

  const db = createServiceClient()

  // Auto-calculate sensible defaults: report deadline = start + 1 week (Sunday 23:59),
  // voting deadline = start + 1 week + 2 days. Admin can edit later in the UI.
  const start = new Date(input.start_date + "T00:00:00Z")
  const reportDeadline = new Date(start.getTime() + 7 * 86400000)
  reportDeadline.setUTCHours(23, 59, 59)
  const votingDeadline = new Date(start.getTime() + 9 * 86400000)
  votingDeadline.setUTCHours(23, 59, 59)

  const { data, error } = await db.from("bootcamp_editions").insert({
    id: crypto.randomUUID(),
    name: input.name,
    edition_number: input.edition_number,
    status: "draft" as const,
    start_date: input.start_date,
    description: input.description || null,
    current_week: 0,
    current_sprint_week: 0,
    phase: "discovery_1",
    report_deadline: reportDeadline.toISOString(),
    voting_deadline: votingDeadline.toISOString(),
  }).select().single()
  return { data, error: error?.message ?? null }
}

export async function updateEdition(id: string, updates: Partial<DBBootcampEdition>) {
  try { await requireAdmin() } catch (e) { return { data: null, error: err(e) } }
  const db = createServiceClient()
  const { data, error } = await db.from("bootcamp_editions").update(updates).eq("id", id).select().single()
  return { data, error: error?.message ?? null }
}

export async function activateEdition(id: string) {
  try { await requireAdmin() } catch (e) { return { data: null, error: err(e) } }
  const db = createServiceClient()
  // Mark any currently active edition as completed first
  await db.from("bootcamp_editions").update({ status: "completed" }).eq("status", "active")
  const { data, error } = await db.from("bootcamp_editions").update({ status: "active" }).eq("id", id).select().single()
  return { data, error: error?.message ?? null }
}

export async function closeEdition(id: string) {
  try { await requireAdmin() } catch (e) { return { data: null, error: err(e) } }
  const db = createServiceClient()
  const { data, error } = await db.from("bootcamp_editions").update({ status: "completed", phase: "completed" }).eq("id", id).select().single()
  return { data, error: error?.message ?? null }
}

export async function getEditions() {
  try { await requireAdmin() } catch (e) { return { data: [], error: err(e) } }
  const db = createServiceClient()
  const { data, error } = await db.from("bootcamp_editions").select("*").order("created_at", { ascending: false })
  return { data: data ?? [], error: error?.message ?? null }
}

export async function updatePhase(editionId: string, phase: string) {
  try { await requireAdmin() } catch (e) { return { error: err(e) } }
  const db = createServiceClient()
  const { error } = await db.from("bootcamp_editions").update({ phase }).eq("id", editionId)
  return { error: error?.message ?? null }
}

// ── Classes CRUD ────────────────────────────────────────────────────────────

export async function createClass(input: Omit<DBClass, "id" | "created_at" | "updated_at">) {
  try { await requireAdmin() } catch (e) { return { data: null, error: err(e) } }
  const db = createServiceClient()
  const { data, error } = await db.from("classes").insert(input).select().single()
  return { data, error: error?.message ?? null }
}

export async function updateClass(id: string, updates: Partial<DBClass>) {
  try { await requireAdmin() } catch (e) { return { data: null, error: err(e) } }
  const db = createServiceClient()
  const { data, error } = await db.from("classes").update(updates).eq("id", id).select().single()
  return { data, error: error?.message ?? null }
}

export async function deleteClass(id: string) {
  try { await requireAdmin() } catch (e) { return { error: err(e) } }
  const db = createServiceClient()
  await db.from("class_attachments").delete().eq("class_id", id)
  await db.from("class_notes").delete().eq("class_id", id)
  const { error } = await db.from("classes").delete().eq("id", id)
  return { error: error?.message ?? null }
}

export async function addClassAttachment(classId: string, name: string, url: string) {
  try { await requireAdmin() } catch (e) { return { data: null, error: err(e) } }
  const db = createServiceClient()
  const { data, error } = await db.from("class_attachments").insert({ class_id: classId, name, url }).select().single()
  return { data, error: error?.message ?? null }
}

export async function deleteClassAttachment(id: string) {
  try { await requireAdmin() } catch (e) { return { error: err(e) } }
  const db = createServiceClient()
  const { error } = await db.from("class_attachments").delete().eq("id", id)
  return { error: error?.message ?? null }
}
