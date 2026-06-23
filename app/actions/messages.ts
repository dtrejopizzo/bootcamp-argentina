"use server"

import { createClient, createServiceClient } from "@/lib/supabase/server"
import { requireUser } from "@/lib/auth-guards"

const BANNED = /puta|culo|mierda|concha|pelotud|idiota|boludo|fuck|shit|sex|porn/i
const HAS_IMAGE = /\.(jpg|jpeg|png|gif|webp|svg|bmp)/i

function err(e: unknown) { return e instanceof Error ? e.message : String(e) }

/**
 * Returns the existing 1:1 conversation between current user and peer, or creates one.
 */
export async function getOrCreateConversation(peerId: string) {
  let me
  try { me = await requireUser() } catch (e) { return { data: null, error: err(e) } }
  if (peerId === me.id) return { data: null, error: "Cannot start a conversation with yourself" }

  const db = createServiceClient()

  // Find a 1:1 conversation that contains both ids exactly
  const { data: candidates } = await db.from("conversations")
    .select("id, participant_ids, is_agent_chat")
    .contains("participant_ids", [me.id])
    .eq("is_agent_chat", false)

  const found = (candidates ?? []).find(c =>
    c.participant_ids.length === 2 &&
    c.participant_ids.includes(me.id) &&
    c.participant_ids.includes(peerId)
  )
  if (found) return { data: { id: found.id }, error: null }

  const { data: created, error } = await db.from("conversations").insert({
    participant_ids: [me.id, peerId],
    is_agent_chat: false,
  }).select("id").single()

  if (error || !created) return { data: null, error: error?.message ?? "could not create" }
  return { data: { id: created.id }, error: null }
}

export async function listMyConversations() {
  let me
  try { me = await requireUser() } catch { return { data: [], error: null } }
  const db = await createClient()

  const { data: convs } = await db.from("conversations")
    .select("*").contains("participant_ids", [me.id])
    .order("created_at", { ascending: false })

  return { data: convs ?? [], error: null }
}

export async function listConversationMessages(conversationId: string) {
  const db = await createClient()
  const { data, error } = await db.from("messages")
    .select("*").eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
  return { data: data ?? [], error: error?.message ?? null }
}

export async function sendDirectMessage(conversationId: string, content: string) {
  let me
  try { me = await requireUser() } catch (e) { return { data: null, flagged: false, error: err(e) } }
  const db = await createClient()

  const trimmed = content.trim()
  if (!trimmed) return { data: null, flagged: false, error: "Empty message" }

  const flagged = BANNED.test(trimmed) || HAS_IMAGE.test(trimmed) || trimmed.includes("data:image")

  const { data, error } = await db.from("messages").insert({
    conversation_id: conversationId,
    sender_id: me.id,
    content: trimmed,
    flagged,
  }).select().single()
  if (error) return { data: null, flagged, error: error.message }

  if (flagged) {
    const adminDb = createServiceClient()
    const { data: admins } = await adminDb.from("users").select("id").eq("role", "admin")
    for (const a of admins ?? []) {
      await adminDb.from("notifications").insert({
        user_id: a.id,
        type: "chat_flagged",
        title: "Mensaje marcado",
        body: `Conversación ${conversationId} tiene un mensaje bloqueado.`,
      })
    }
  }

  return { data, flagged, error: null }
}
