"use client"

import { useEffect, useRef, useState } from "react"
import { Send, Zap } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { AppNavBar } from "@/components/AppNavBar"
import { getLevel } from "@/lib/auth"
import type { DBAgent, DBAgentMessage, DBUser, DBProject, DBBootcampEdition } from "@/lib/supabase/types"

const PURPLE = "#B388FF"

function MessageBubble({ msg, agentEmoji }: { msg: DBAgentMessage; agentEmoji: string }) {
  const isAgent = msg.role === "agent"
  return (
    <div className={`flex gap-2 ${isAgent ? "" : "flex-row-reverse"}`}>
      {isAgent && (
        <div className="w-7 h-7 flex items-center justify-center text-base shrink-0 mt-0.5"
             style={{ border: "1.5px solid #1a1a1a", background: PURPLE + "40" }}>
          {agentEmoji}
        </div>
      )}
      <div className={`max-w-[80%] ${isAgent ? "" : "ml-auto"}`}>
        <div
          className="p-3 text-sm leading-relaxed whitespace-pre-wrap"
          style={{
            border: "1.5px solid #1a1a1a20",
            background: isAgent
              ? msg.type === "alert" ? "#FEF9C3" : msg.type === "celebration" ? "#D1FAE5" : "#fafafa"
              : "#FFF7E0",
            color: "#1a1a1a",
          }}
        >
          {msg.content.split(/(\*\*.*?\*\*)/).map((part, i) =>
            part.startsWith("**") && part.endsWith("**")
              ? <strong key={i}>{part.slice(2, -2)}</strong>
              : <span key={i}>{part}</span>
          )}
        </div>
        <div className={`text-zinc-400 text-xs mt-1 ${isAgent ? "" : "text-right"}`}>
          {new Date(msg.created_at).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}
          {" · "}
          {new Date(msg.created_at).toLocaleDateString("es-AR", { day: "numeric", month: "short" })}
        </div>
      </div>
    </div>
  )
}

export default function AgentPage() {
  const [profile, setProfile] = useState<DBUser | null>(null)
  const [agent, setAgent]     = useState<DBAgent | null>(null)
  const [messages, setMessages] = useState<DBAgentMessage[]>([])
  const [edition, setEdition] = useState<DBBootcampEdition | null>(null)
  const [project, setProject] = useState<Pick<DBProject, "name"> | null>(null)
  const [input, setInput]     = useState("")
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    const db = createClient()
    let cancelled = false

    async function load() {
      const { data: { user: authUser } } = await db.auth.getUser()
      if (!authUser) { router.push("/login"); return }
      const { data: prof } = await db.from("users").select("*").eq("id", authUser.id).single()
      if (!prof) { router.push("/login"); return }
      if (prof.role === "admin") { router.push("/admin"); return }
      if (cancelled) return
      setProfile(prof)

      const { data: ag } = await db.from("agents").select("*").eq("user_id", prof.id).maybeSingle()
      if (cancelled) return
      setAgent(ag ?? null)

      if (ag) {
        const { data: msgs } = await db.from("agent_messages").select("*").eq("agent_id", ag.id).order("created_at", { ascending: true })
        if (!cancelled) setMessages(msgs ?? [])
      }

      const { data: ed } = await db.from("bootcamp_editions").select("*").eq("status", "active").maybeSingle()
      if (!cancelled) setEdition(ed ?? null)

      if (prof.project_id) {
        const { data: p } = await db.from("projects").select("name").eq("id", prof.project_id).maybeSingle()
        if (!cancelled) setProject(p ?? null)
      }
    }

    load()
    return () => { cancelled = true }
  }, [router])

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }) }, [messages, isTyping])

  const sendMessage = async () => {
    if (!input.trim() || !agent) return
    const msg = input.trim()
    setInput("")

    const tempUser: DBAgentMessage = {
      id: `tmp-${Date.now()}`, agent_id: agent.id, role: "user", content: msg, type: "user",
      created_at: new Date().toISOString(),
    }
    setMessages(prev => [...prev, tempUser])
    setIsTyping(true)
    try {
      const res = await fetch("/api/agent", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId: agent.id, message: msg }),
      })
      const data = await res.json()
      setIsTyping(false)
      if (data.content) {
        const reply: DBAgentMessage = {
          id: data.messageId ?? `tmp-${Date.now() + 1}`,
          agent_id: agent.id, role: "agent", content: data.content, type: "guidance",
          created_at: new Date().toISOString(),
        }
        setMessages(prev => [...prev, reply])
      } else {
        setMessages(prev => [...prev, {
          id: `err-${Date.now()}`, agent_id: agent.id, role: "agent",
          content: `⚠ ${data.error ?? "No pude procesar tu mensaje."}`,
          type: "alert", created_at: new Date().toISOString(),
        }])
      }
    } catch (e) {
      setIsTyping(false)
      setMessages(prev => [...prev, {
        id: `err-${Date.now()}`, agent_id: agent.id, role: "agent",
        content: `⚠ Error de red: ${e instanceof Error ? e.message : "no pude llegar al servidor"}`,
        type: "alert", created_at: new Date().toISOString(),
      }])
    }
  }

  const handleLogout = async () => {
    const db = createClient()
    await db.auth.signOut()
    router.push("/")
  }

  if (!profile) return null

  if (!agent) {
    return (
      <div className="min-h-screen text-zinc-900 font-mono flex items-center justify-center p-6">
        <div className="max-w-md text-center">
          <Zap className="h-10 w-10 text-zinc-300 mx-auto mb-3" />
          <p className="text-zinc-700 text-sm mb-2">Todavía no tenés un agente asignado.</p>
          <p className="text-zinc-500 text-xs mb-4">Volvé a la página de inicio del bootcamp; el agente se crea cuando completás el onboarding.</p>
          <Link href="/dashboard" className="text-xs font-bold px-4 py-2"
                style={{ border: "1.5px solid #1a1a1a", background: "#FCB832", boxShadow: "2px 2px 0 #1a1a1a" }}>
            Ir al dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen text-zinc-900 font-mono flex flex-col">
      <AppNavBar
        user={{ name: profile.name, score: profile.score, agentId: agent.id } as any}
        onLogout={handleLogout} />
      <div className="border-b border-zinc-200 bg-white/80">
        <div className="container mx-auto px-4 py-2 flex items-center gap-3 max-w-4xl">
          <div className="w-8 h-8 flex items-center justify-center text-xl"
               style={{ border: "2px solid #1a1a1a", background: PURPLE }}>
            {agent.emoji}
          </div>
          <div className="flex-1">
            <div className="font-bold text-zinc-900 text-sm">{agent.name.toUpperCase()}</div>
            <div className="text-zinc-400 text-xs">Tu agente personal · siempre disponible</div>
          </div>
          <span className="text-xs font-bold px-2 py-0.5 flex items-center gap-1.5"
                style={{ border: "1.5px solid #1a1a1a", background: "#06D6A0" }}>
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-900 animate-pulse" />
            ONLINE
          </span>
        </div>
      </div>

      <div className="container mx-auto px-4 py-4 max-w-4xl flex-1 flex flex-col gap-4">
        <div className="flex gap-4 flex-1 min-h-0">
          <div className="flex-1 flex flex-col min-w-0">
            <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1" style={{ maxHeight: "calc(100vh - 260px)" }}>
              {messages.length === 0 && (
                <p className="text-zinc-400 text-xs text-center pt-8">Sé el primero en escribirle a {agent.name.split(" ")[0]}</p>
              )}
              {messages.map(m => <MessageBubble key={m.id} msg={m} agentEmoji={agent.emoji} />)}
              {isTyping && (
                <div className="flex gap-2">
                  <div className="w-7 h-7 flex items-center justify-center text-base shrink-0"
                       style={{ border: "1.5px solid #1a1a1a", background: PURPLE + "40" }}>
                    {agent.emoji}
                  </div>
                  <div className="p-3 text-zinc-500 text-sm" style={{ border: "1.5px solid #1a1a1a20", background: "#fafafa" }}>
                    <span className="animate-pulse">escribiendo...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="flex gap-2">
              <input
                value={input} onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
                className="flex-1 text-sm px-3 py-2 font-mono"
                style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }}
                placeholder={`Escribile a ${agent.name}...`}
              />
              <button onClick={sendMessage} disabled={!input.trim() || isTyping}
                      className="text-xs font-bold px-3 py-2"
                      style={{ border: "1.5px solid #1a1a1a", background: PURPLE, boxShadow: "2px 2px 0 #1a1a1a" }}>
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="w-64 shrink-0 hidden md:flex flex-col gap-3">
            <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "3px 3px 0 #1a1a1a" }}>
              <div className="p-3" style={{ borderBottom: "1.5px solid #1a1a1a", background: PURPLE + "20" }}>
                <span className="text-xs font-bold tracking-wider text-zinc-500">FOCO DE LA SEMANA</span>
              </div>
              <div className="p-3"><p className="text-zinc-600 text-xs leading-relaxed">{agent.weekly_focus}</p></div>
            </div>

            <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "3px 3px 0 #1a1a1a" }}>
              <div className="p-3" style={{ borderBottom: "1.5px solid #1a1a1a", background: PURPLE + "20" }}>
                <span className="text-xs font-bold tracking-wider text-zinc-500">TU ESTADO</span>
              </div>
              <div className="p-3 space-y-2">
                <div className="flex justify-between"><span className="text-zinc-500 text-xs">Score</span><span className="text-zinc-900 text-xs font-bold">{profile.score.toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500 text-xs">Nivel</span><span className="text-zinc-900 text-xs font-bold">{getLevel(profile.score)}</span></div>
                {edition && <div className="flex justify-between"><span className="text-zinc-500 text-xs">Sprint</span><span className="text-zinc-900 text-xs font-bold">{edition.current_sprint_week}/8</span></div>}
                <div className="flex justify-between"><span className="text-zinc-500 text-xs">Streak</span><span className="text-zinc-900 text-xs font-bold">{profile.login_streak} días</span></div>
                {project && <div className="flex justify-between"><span className="text-zinc-500 text-xs">Proyecto</span><span className="text-zinc-900 text-xs font-bold truncate max-w-[100px]">{project.name}</span></div>}
              </div>
            </div>

            <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "3px 3px 0 #1a1a1a" }}>
              <div className="p-3" style={{ borderBottom: "1.5px solid #1a1a1a", background: PURPLE + "20" }}>
                <span className="text-xs font-bold tracking-wider text-zinc-500">PREGUNTAS RÁPIDAS</span>
              </div>
              <div className="p-3 space-y-1.5">
                {[
                  "¿Cómo sumo más puntos?",
                  "Ayudame con mi reporte",
                  "¿Cómo valido mi idea?",
                  "¿Cómo armo un equipo?",
                ].map(q => (
                  <button key={q} onClick={() => setInput(q)}
                          className="w-full text-left text-xs text-zinc-500 hover:text-zinc-900 p-1.5 transition-all"
                          style={{ border: "1.5px solid #1a1a1a10" }}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
