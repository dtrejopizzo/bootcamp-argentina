"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Send } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { DBConversation, DBMessage, DBUser, DBAgent, DBAgentMessage } from "@/lib/supabase/types"

const PURPLE = "#B388FF"
const BLUE = "#4CC9F0"
const AGENT_PSEUDO_ID = "__agent__"

type DMConv = DBConversation & {
  peer: { id: string; name: string; emoji: string; role: string }
  lastMessage?: DBMessage | null
  hasFlagged: boolean
}

export function ChatsTab({
  currentUserId,
  openConvId,
}: {
  currentUserId: string
  openConvId: string | null
}) {
  const [conversations, setConversations] = useState<DMConv[]>([])
  const [agent, setAgent]                 = useState<DBAgent | null>(null)
  const [agentMessages, setAgentMessages] = useState<DBAgentMessage[]>([])

  const [activeId, setActiveId] = useState<string | null>(openConvId)
  const [messages, setMessages] = useState<DBMessage[]>([])
  const [input, setInput]       = useState("")
  const [blocked, setBlocked]   = useState<string | null>(null)
  const [isAgentTyping, setIsAgentTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // ── Initial load: my agent + all my conversations ──
  const reloadConversations = useCallback(async () => {
    const db = createClient()
    const { data: convs } = await db.from("conversations")
      .select("*").contains("participant_ids", [currentUserId])
      .eq("is_agent_chat", false)
      .order("created_at", { ascending: false })

    if (!convs || convs.length === 0) { setConversations([]); return }

    const peerIds = [...new Set(convs.flatMap(c => c.participant_ids).filter(id => id !== currentUserId))]
    const [{ data: peers }, { data: peerAgents }] = await Promise.all([
      db.from("users").select("id, name, team_id, is_solo_founder").in("id", peerIds),
      db.from("agents").select("user_id, emoji").in("user_id", peerIds),
    ])
    const peerMap = new Map((peers ?? []).map(p => [p.id, p]))
    const agentMap = new Map((peerAgents ?? []).map(a => [a.user_id, a.emoji]))

    // Last message per conversation
    const enriched: DMConv[] = []
    for (const c of convs) {
      const peerId = c.participant_ids.find(id => id !== currentUserId)!
      const peer = peerMap.get(peerId)
      const { data: lastMsgs } = await db.from("messages")
        .select("*").eq("conversation_id", c.id)
        .order("created_at", { ascending: false }).limit(1)
      const last = lastMsgs?.[0] ?? null
      const { data: flaggedRows } = await db.from("messages")
        .select("id").eq("conversation_id", c.id).eq("flagged", true).limit(1)

      enriched.push({
        ...c,
        peer: {
          id: peerId,
          name: peer?.name ?? "Pioneer",
          emoji: agentMap.get(peerId) ?? "👤",
          role: peer?.team_id ? "Equipo" : peer?.is_solo_founder ? "Solo Founder" : "Pioneer",
        },
        lastMessage: last,
        hasFlagged: (flaggedRows ?? []).length > 0,
      })
    }
    setConversations(enriched)
  }, [currentUserId])

  const loadAgent = useCallback(async () => {
    const db = createClient()
    const { data: ag } = await db.from("agents").select("*").eq("user_id", currentUserId).maybeSingle()
    setAgent(ag ?? null)
    if (ag) {
      const { data: msgs } = await db.from("agent_messages")
        .select("*").eq("agent_id", ag.id).order("created_at", { ascending: true })
      setAgentMessages(msgs ?? [])
    }
  }, [currentUserId])

  useEffect(() => { reloadConversations() }, [reloadConversations])
  useEffect(() => { loadAgent() }, [loadAgent])

  // openConvId → switch
  useEffect(() => { if (openConvId) setActiveId(openConvId) }, [openConvId])

  // Load messages for active conversation
  useEffect(() => {
    if (!activeId || activeId === AGENT_PSEUDO_ID) { setMessages([]); return }
    const db = createClient()
    let cancelled = false
    db.from("messages").select("*").eq("conversation_id", activeId)
      .order("created_at", { ascending: true })
      .then(({ data }) => { if (!cancelled) setMessages(data ?? []) })

    // Realtime subscription
    const ch = db.channel(`conv-${activeId}`)
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${activeId}` },
        (payload) => { setMessages(prev => [...prev, payload.new as DBMessage]) })
      .subscribe()

    return () => { cancelled = true; db.removeChannel(ch) }
  }, [activeId])

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }) }, [messages, agentMessages, isAgentTyping])

  const send = async () => {
    if (!input.trim() || !activeId) return
    const text = input.trim()
    setInput("")
    setBlocked(null)

    if (activeId === AGENT_PSEUDO_ID) {
      if (!agent) return
      // Optimistic
      const tempUser: DBAgentMessage = {
        id: `tmp-${Date.now()}`, agent_id: agent.id, role: "user", content: text, type: "user",
        created_at: new Date().toISOString(),
      }
      setAgentMessages(prev => [...prev, tempUser])
      setIsAgentTyping(true)
      try {
        const res = await fetch("/api/agent", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ agentId: agent.id, message: text }),
        })
        const data = await res.json()
        setIsAgentTyping(false)
        if (data.content) {
          const reply: DBAgentMessage = {
            id: data.messageId ?? `tmp-${Date.now() + 1}`,
            agent_id: agent.id, role: "agent", content: data.content, type: "guidance",
            created_at: new Date().toISOString(),
          }
          setAgentMessages(prev => [...prev, reply])
        } else {
          setAgentMessages(prev => [...prev, {
            id: `err-${Date.now()}`, agent_id: agent.id, role: "agent",
            content: `⚠ ${data.error ?? "No pude procesar tu mensaje."}`,
            type: "alert", created_at: new Date().toISOString(),
          }])
        }
      } catch (e) {
        setIsAgentTyping(false)
        setAgentMessages(prev => [...prev, {
          id: `err-${Date.now()}`, agent_id: agent.id, role: "agent",
          content: `⚠ Error de red: ${e instanceof Error ? e.message : "no pude llegar al servidor"}`,
          type: "alert", created_at: new Date().toISOString(),
        }])
      }
      return
    }

    const { sendDirectMessage } = await import("@/app/actions/messages")
    const result = await sendDirectMessage(activeId, text)
    if (result.flagged) {
      setBlocked("Mensaje bloqueado: lenguaje inapropiado o contenido no permitido. La conversación quedó marcada para el admin.")
    }
    if (result.error) {
      setBlocked(result.error)
    }
    // Realtime will pick up the insert
    await reloadConversations()
  }

  const activeConv = activeId && activeId !== AGENT_PSEUDO_ID
    ? conversations.find(c => c.id === activeId) ?? null
    : null
  const isAgentActive = activeId === AGENT_PSEUDO_ID

  return (
    <div className="flex min-h-0 gap-3" style={{ height: "calc(100% - 2rem)" }}>
      {/* Conversation list */}
      <div className="w-56 shrink-0 flex flex-col min-h-0"
           style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
        <div className="p-3 shrink-0" style={{ borderBottom: "1.5px solid #1a1a1a", background: BLUE + "20" }}>
          <span className="text-xs font-bold tracking-widest text-zinc-700">CONVERSACIONES</span>
        </div>
        <div className="flex-1 overflow-y-auto">
          {/* Agent pinned at top */}
          {agent && (
            <button
              onClick={() => setActiveId(AGENT_PSEUDO_ID)}
              className="w-full text-left p-3 transition-all"
              style={{
                borderBottom: "1px solid #1a1a1a15",
                background: isAgentActive ? PURPLE + "25" : PURPLE + "08",
                borderLeft: isAgentActive ? `3px solid ${PURPLE}` : "3px solid transparent",
              }}
            >
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-base leading-none">{agent.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-zinc-900 text-xs font-semibold truncate flex items-center gap-1">
                    {agent.name} <span className="text-xs px-1 font-bold" style={{ background: PURPLE, fontSize: "8px" }}>📌</span>
                  </div>
                  <div className="text-zinc-400 text-xs truncate">Tu agente personal</div>
                </div>
              </div>
            </button>
          )}

          {conversations.length === 0 && !agent && (
            <p className="text-zinc-400 text-xs p-4 text-center leading-relaxed">
              Todavía no tenés conversaciones. Enviá un mensaje desde la pestaña Comunidad.
            </p>
          )}
          {conversations.map(c => {
            const isActive = activeId === c.id
            return (
              <button
                key={c.id}
                onClick={() => { setActiveId(c.id); setBlocked(null) }}
                className="w-full text-left p-3 transition-all"
                style={{
                  borderBottom: "1px solid #1a1a1a15",
                  background: isActive ? BLUE + "25" : "transparent",
                  borderLeft: isActive ? `3px solid ${BLUE}` : "3px solid transparent",
                }}
              >
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-base leading-none">{c.peer.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-zinc-900 text-xs font-semibold truncate">{c.peer.name}</div>
                    <div className="text-zinc-400 text-xs truncate">{c.peer.role}</div>
                  </div>
                  {c.hasFlagged && <span title="Conversación marcada" className="text-red-500 text-xs">⚠</span>}
                </div>
                {c.lastMessage && (
                  <p className="text-zinc-400 text-xs truncate mt-1 pl-6">
                    {c.lastMessage.sender_id === currentUserId ? "Vos: " : ""}{c.lastMessage.content}
                  </p>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Active panel */}
      {isAgentActive && agent ? (
        <div className="flex-1 flex flex-col min-h-0"
             style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <div className="flex items-center gap-3 p-3 shrink-0"
               style={{ borderBottom: "1.5px solid #1a1a1a", background: PURPLE + "25" }}>
            <span className="text-xl">{agent.emoji}</span>
            <div className="flex-1">
              <div className="font-bold text-zinc-900 text-sm">{agent.name}</div>
              <div className="text-zinc-400 text-xs">Tu agente personal</div>
            </div>
            <span className="text-xs font-bold px-2 py-0.5"
                  style={{ border: "1.5px solid #1a1a1a", background: PURPLE }}>AGENTE IA</span>
          </div>
          <div className="px-3 py-1.5 shrink-0 text-xs text-zinc-500 flex items-center gap-1.5"
               style={{ borderBottom: "1px solid #1a1a1a10", background: PURPLE + "10" }}>
            <span>{agent.emoji}</span> Tu asistente personal del bootcamp — preguntale lo que quieras
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {agentMessages.map(m => (
              <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className="max-w-[75%] text-xs p-2.5 leading-relaxed whitespace-pre-line"
                     style={{ border: "1.5px solid #1a1a1a20", background: m.role === "user" ? PURPLE + "20" : "#fafafa" }}>
                  <span className="text-zinc-800">{m.content}</span>
                </div>
              </div>
            ))}
            {isAgentTyping && (
              <div className="text-xs p-2" style={{ border: "1.5px solid #1a1a1a15", background: "#fafafa" }}>
                <span className="animate-pulse text-zinc-400">{agent.emoji} escribiendo...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          <div className="flex gap-2 p-2 shrink-0" style={{ borderTop: "1.5px solid #1a1a1a" }}>
            <input value={input} onChange={e => setInput(e.target.value)}
                   onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send() } }}
                   placeholder={`Escribile a ${agent.name.split(" ")[0]}...`}
                   className="flex-1 text-xs px-3 py-2 font-mono"
                   style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }} />
            <button onClick={send} disabled={!input.trim()}
                    className="text-xs font-bold px-3 py-2"
                    style={{ border: "1.5px solid #1a1a1a", background: PURPLE, boxShadow: "2px 2px 0 #1a1a1a" }}>
              <Send className="h-3 w-3" />
            </button>
          </div>
        </div>
      ) : activeConv ? (
        <div className="flex-1 flex flex-col min-h-0"
             style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          <div className="flex items-center gap-3 p-3 shrink-0"
               style={{ borderBottom: "1.5px solid #1a1a1a", background: activeConv.hasFlagged ? "#FEE2E2" : BLUE + "15" }}>
            <span className="text-xl">{activeConv.peer.emoji}</span>
            <div className="flex-1">
              <div className="font-bold text-zinc-900 text-sm">{activeConv.peer.name}</div>
              <div className="text-zinc-400 text-xs">{activeConv.peer.role}</div>
            </div>
            {activeConv.hasFlagged && (
              <span className="text-xs font-bold px-2 py-0.5"
                    style={{ border: "1.5px solid #ef4444", background: "#FEE2E2", color: "#ef4444" }}>
                ⚠ MARCADA
              </span>
            )}
          </div>
          <div className="px-3 py-1.5 shrink-0 text-xs text-zinc-400 flex items-center gap-1.5"
               style={{ borderBottom: "1px solid #1a1a1a10", background: "#fafafa" }}>
            <span>🔒</span> Los mensajes son monitoreados · No se permiten imágenes ni lenguaje inapropiado
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {messages.length === 0 && (
              <p className="text-zinc-400 text-xs text-center pt-8">Sé el primero en escribir algo</p>
            )}
            {messages.map(m => {
              const fromMe = m.sender_id === currentUserId
              return (
                <div key={m.id} className={`flex ${fromMe ? "justify-end" : "justify-start"}`}>
                  <div className="max-w-[75%] text-xs p-2.5 leading-relaxed"
                       style={{ border: "1.5px solid #1a1a1a20", background: fromMe ? BLUE + "30" : "#fafafa" }}>
                    {!fromMe && <span className="font-semibold text-zinc-500 block mb-0.5">{activeConv.peer.name.split(" ")[0]}</span>}
                    <span className="text-zinc-800 whitespace-pre-line">{m.content}</span>
                    <span className="text-zinc-300 text-xs block mt-0.5 text-right">
                      {new Date(m.created_at).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                </div>
              )
            })}
            <div ref={messagesEndRef} />
          </div>
          {blocked && (
            <div className="px-3 py-2 shrink-0 text-xs font-bold"
                 style={{ borderTop: "1.5px solid #ef4444", background: "#FEE2E2", color: "#ef4444" }}>
              {blocked}
            </div>
          )}
          <div className="flex gap-2 p-2 shrink-0" style={{ borderTop: "1.5px solid #1a1a1a" }}>
            <input value={input} onChange={e => setInput(e.target.value)}
                   onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send() } }}
                   placeholder={`Escribile a ${activeConv.peer.name.split(" ")[0]}... (solo texto)`}
                   className="flex-1 text-xs px-3 py-2 font-mono"
                   style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }} />
            <button onClick={send} disabled={!input.trim()}
                    className="text-xs font-bold px-3 py-2"
                    style={{ border: "1.5px solid #1a1a1a", background: BLUE, boxShadow: "2px 2px 0 #1a1a1a" }}>
              <Send className="h-3 w-3" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center" style={{ border: "2px solid #1a1a1a20", background: "#fafafa" }}>
          <div className="text-center">
            <div className="text-3xl mb-3">💬</div>
            <p className="text-zinc-400 text-sm">Seleccioná una conversación</p>
            <p className="text-zinc-300 text-xs mt-1">o enviá un mensaje desde Comunidad</p>
          </div>
        </div>
      )}
    </div>
  )
}
