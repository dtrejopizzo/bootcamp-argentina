"use server"

import { createClient } from "@/lib/supabase/server"

export async function sendAgentMessage(agentId: string, userId: string, content: string) {
  const db = await createClient()

  // Save user message
  await db.from("agent_messages").insert({
    agent_id: agentId, role: "user", type: "user", content,
  })

  // Award agent_checkin points (5 pts per message, capped server-side in production)
  await db.rpc("award_points", {
    p_user_id: userId, p_type: "agent_checkin", p_amount: 5,
    p_metadata: { agent_id: agentId },
  })

  // Call AI (Groq) via Route Handler — returns streamed response
  // For now: return signal to client to call /api/agent/chat
  return { needsAiResponse: true, agentId, userId }
}

export async function saveAgentResponse(agentId: string, content: string) {
  const db = await createClient()
  const { data, error } = await db.from("agent_messages").insert({
    agent_id: agentId, role: "agent", type: "guidance", content,
  }).select().single()
  return { data, error: error?.message ?? null }
}

export async function markNotificationRead(notificationId: string) {
  const db = await createClient()
  await db.from("notifications").update({ read: true }).eq("id", notificationId)
}

export async function sendMessage(conversationId: string, senderId: string, content: string) {
  const db = await createClient()

  // Server-side moderation
  const BANNED = /puta|culo|mierda|concha|pelotud|idiota|boludo|fuck|shit|sex|porn/i
  const HAS_IMAGE = /\.(jpg|jpeg|png|gif|webp|svg|bmp)/i

  const flagged = BANNED.test(content) || HAS_IMAGE.test(content) || content.includes("data:image")

  const { data, error } = await db.from("messages").insert({
    conversation_id: conversationId,
    sender_id: senderId,
    content,
    flagged,
  }).select().single()

  if (flagged) {
    // Notify admin
    const { data: admins } = await db.from("users").select("id").eq("role", "admin")
    for (const admin of admins ?? []) {
      await db.from("notifications").insert({
        user_id: admin.id,
        type: "chat_flagged",
        title: "Conversación marcada",
        body: `Mensaje bloqueado en conversación ${conversationId}`,
      })
    }
  }

  return { data, flagged, error: error?.message ?? null }
}
