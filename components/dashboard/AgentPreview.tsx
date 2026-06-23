"use client"

import { useEffect, useState } from "react"
import { ChevronRight } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { DBAgent, DBAgentMessage } from "@/lib/supabase/types"

const PURPLE = "#B388FF"

export function AgentPreview({ userId, onOpenChat }: { userId: string; onOpenChat: () => void }) {
  const [agent, setAgent] = useState<DBAgent | null>(null)
  const [lastMessages, setLastMessages] = useState<DBAgentMessage[]>([])

  useEffect(() => {
    const db = createClient()
    let cancelled = false

    async function load() {
      const { data: ag } = await db.from("agents").select("*").eq("user_id", userId).maybeSingle()
      if (cancelled || !ag) return
      setAgent(ag)
      const { data: msgs } = await db.from("agent_messages")
        .select("*").eq("agent_id", ag.id).order("created_at", { ascending: false }).limit(2)
      if (cancelled) return
      setLastMessages((msgs ?? []).reverse())
    }

    load()
    return () => { cancelled = true }
  }, [userId])

  if (!agent) return null

  return (
    <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
      <div className="flex items-center justify-between p-3" style={{ borderBottom: "1.5px solid #1a1a1a", background: PURPLE + "20" }}>
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 flex items-center justify-center text-xl"
               style={{ border: "2px solid #1a1a1a", background: PURPLE + "30" }}>
            {agent.emoji}
          </div>
          <div>
            <div className="font-bold text-zinc-900 text-sm">{agent.name.toUpperCase()}</div>
            <div className="text-zinc-500 text-xs">Tu agente personal</div>
          </div>
        </div>
        <button
          onClick={onOpenChat}
          className="text-xs font-bold px-3 py-1.5 flex items-center gap-1"
          style={{ border: "1.5px solid #1a1a1a", background: PURPLE, boxShadow: "2px 2px 0 #1a1a1a" }}
        >
          Chat <ChevronRight className="h-3 w-3" />
        </button>
      </div>
      <div className="p-3">
        <div className="text-xs p-2.5 mb-2" style={{ border: "1.5px solid #1a1a1a20", background: "#fafafa" }}>
          <span className="font-semibold text-zinc-700">Foco: </span>
          <span className="text-zinc-600">{agent.weekly_focus}</span>
        </div>
        <div className="space-y-1.5">
          {lastMessages.length === 0 && (
            <div className="text-xs text-zinc-400 p-2 text-center">Sin mensajes todavía. Escribile a tu agente desde el botón flotante.</div>
          )}
          {lastMessages.map(m => (
            <div
              key={m.id}
              className={`text-xs p-2 ${m.role === "agent" ? "" : "ml-6"}`}
              style={{ border: "1.5px solid #1a1a1a15", background: m.role === "agent" ? "#fafafa" : "#fff7e0" }}
            >
              <span className="font-semibold text-zinc-500">{m.role === "agent" ? `${agent.emoji}` : "Vos"}: </span>
              <span className="text-zinc-700">{m.content.length > 80 ? m.content.slice(0, 80) + "..." : m.content}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
