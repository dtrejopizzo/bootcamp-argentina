"use client"

import { useEffect, useRef, useState } from "react"
import { Maximize2, Send, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { DBAgent, DBAgentMessage } from "@/lib/supabase/types"

const PURPLE = "#B388FF"

export function FloatingAgentChat({ userId, onOpenFull }: { userId: string; onOpenFull: () => void }) {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState("")
  const [isTyping, setIsTyping] = useState(false)
  const [agent, setAgent] = useState<DBAgent | null>(null)
  const [messages, setMessages] = useState<DBAgentMessage[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Load agent + messages
  useEffect(() => {
    const db = createClient()
    let cancelled = false

    async function load() {
      const { data: ag } = await db.from("agents").select("*").eq("user_id", userId).maybeSingle()
      if (cancelled || !ag) return
      setAgent(ag)
      const { data: msgs } = await db.from("agent_messages")
        .select("*").eq("agent_id", ag.id).order("created_at", { ascending: true })
      if (!cancelled) setMessages(msgs ?? [])
    }
    load()
    return () => { cancelled = true }
  }, [userId])

  useEffect(() => {
    if (open) messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, isTyping, open])

  const sendMessage = async () => {
    if (!input.trim() || !agent) return
    const msg = input.trim()
    setInput("")

    // Optimistic
    const tempUser: DBAgentMessage = {
      id: `tmp-${Date.now()}`,
      agent_id: agent.id,
      role: "user",
      content: msg,
      type: "user",
      created_at: new Date().toISOString(),
    }
    setMessages(prev => [...prev, tempUser])
    setIsTyping(true)

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId: agent.id, message: msg }),
      })
      const data = await res.json()
      setIsTyping(false)
      if (data.content) {
        const agentMsg: DBAgentMessage = {
          id: data.messageId ?? `tmp-${Date.now() + 1}`,
          agent_id: agent.id,
          role: "agent",
          content: data.content,
          type: "guidance",
          created_at: new Date().toISOString(),
        }
        setMessages(prev => [...prev, agentMsg])
      } else {
        const errMsg: DBAgentMessage = {
          id: `err-${Date.now()}`, agent_id: agent.id, role: "agent",
          content: `⚠ ${data.error ?? "No pude procesar tu mensaje."}`,
          type: "alert", created_at: new Date().toISOString(),
        }
        setMessages(prev => [...prev, errMsg])
      }
    } catch (e) {
      setIsTyping(false)
      const errMsg: DBAgentMessage = {
        id: `err-${Date.now()}`, agent_id: agent.id, role: "agent",
        content: `⚠ Error de red: ${e instanceof Error ? e.message : "no pude llegar al servidor"}`,
        type: "alert", created_at: new Date().toISOString(),
      }
      setMessages(prev => [...prev, errMsg])
    }
  }

  if (!agent) return null

  return (
    <>
      {open && (
        <div
          className="fixed bottom-20 right-4 z-50 flex flex-col"
          style={{ width: 340, height: 460, border: "2px solid #1a1a1a", background: "#fff", boxShadow: "6px 6px 0 #1a1a1a" }}
        >
          <div className="flex items-center justify-between p-3 shrink-0"
               style={{ borderBottom: "2px solid #1a1a1a", background: PURPLE }}>
            <div className="flex items-center gap-2">
              <span className="text-xl">{agent.emoji}</span>
              <div>
                <div className="font-bold text-zinc-900 text-sm leading-none">{agent.name}</div>
                <div className="text-xs text-zinc-700 leading-none mt-0.5">Tu agente personal</div>
              </div>
            </div>
            <div className="flex gap-1">
              <button onClick={() => { setOpen(false); onOpenFull() }} className="p-1.5"
                      style={{ border: "1.5px solid #1a1a1a30" }} title="Ver historial completo">
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => setOpen(false)} className="p-1.5" style={{ border: "1.5px solid #1a1a1a30" }}>
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {messages.map(m => (
              <div key={m.id} className={`text-xs p-2 leading-relaxed ${m.role === "user" ? "ml-8" : ""}`}
                   style={{ border: "1.5px solid #1a1a1a15", background: m.role === "agent" ? "#fafafa" : PURPLE + "20" }}>
                <span className="whitespace-pre-line text-zinc-800">{m.content}</span>
              </div>
            ))}
            {isTyping && (
              <div className="text-xs p-2" style={{ border: "1.5px solid #1a1a1a15", background: "#fafafa" }}>
                <span className="animate-pulse text-zinc-400">{agent.emoji} escribiendo...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="flex gap-2 p-2 shrink-0" style={{ borderTop: "2px solid #1a1a1a" }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
              placeholder={`Escribile a ${agent.name.split(" ")[0]}...`}
              className="flex-1 text-xs px-2 py-1.5 font-mono"
              style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }}
            />
            <button onClick={sendMessage} disabled={!input.trim() || isTyping}
                    className="text-xs font-bold px-2 py-1.5"
                    style={{ border: "1.5px solid #1a1a1a", background: PURPLE, boxShadow: "2px 2px 0 #1a1a1a" }}>
              <Send className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-4 right-4 z-50 w-14 h-14 flex items-center justify-center text-2xl transition-all"
        style={{
          border: "2px solid #1a1a1a",
          background: open ? "#1a1a1a" : PURPLE,
          boxShadow: open ? "none" : "3px 3px 0 #1a1a1a",
          borderRadius: "50%",
        }}
        title={`Chatear con ${agent.name}`}
      >
        {open ? <X className="h-5 w-5 text-white" /> : <span>{agent.emoji}</span>}
      </button>
    </>
  )
}
