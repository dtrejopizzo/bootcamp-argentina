import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

/**
 * POST /api/agent
 * Body: { agentId: string, message: string }
 *
 * Calls Groq (Llama 3.1 70B) with full context about the pioneer.
 * Saves the response to agent_messages and returns it.
 */
export async function POST(req: NextRequest) {
  const db = await createClient()

  // Auth check
  const { data: { user } } = await db.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { agentId, message } = await req.json()
  if (!agentId || !message) return NextResponse.json({ error: "Missing agentId or message" }, { status: 400 })

  // Load context
  const [{ data: agent }, { data: profile }, { data: edition }] = await Promise.all([
    db.from("agents").select("*").eq("id", agentId).single(),
    db.from("users").select("*").eq("id", user.id).single(),
    db.from("bootcamp_editions").select("*").eq("status", "active").single(),
  ])

  if (!agent) return NextResponse.json({ error: "Agent not found" }, { status: 404 })

  // Get project + recent messages
  const { data: project } = profile?.project_id
    ? await db.from("projects").select("name, problem_statement").eq("id", profile.project_id).single()
    : { data: null }

  const { data: history } = await db.from("agent_messages")
    .select("role, content").eq("agent_id", agentId)
    .order("created_at", { ascending: true }).limit(20)

  // Build Groq request
  const GROQ_API_KEY = process.env.GROQ_API_KEY
  if (!GROQ_API_KEY) {
    // Fallback: keyword-based mock response (keeps working without Groq)
    const lower = message.toLowerCase()
    let response = `Entendido, ${profile?.name?.split(" ")[0] ?? "Pioneer"}. Estamos en Sprint ${edition?.current_sprint_week ?? 1}. ¿En qué más te puedo ayudar?`
    if (lower.includes("punt") || lower.includes("score"))
      response = `Para sumar puntos esta semana:\n1. Entregar reporte (+60 pts)\n2. Entrega anticipada (+30 pts)\n3. Incluir URL del proyecto (+20 pts)\n4. Completar 10 votos (+40 pts)`
    else if (lower.includes("reporte") || lower.includes("semana"))
      response = `Sprint ${edition?.current_sprint_week}, Semana ${edition?.current_week}. El reporte vence el domingo. ¡Entregalo antes del jueves para el bonus de +30 pts!`
    else if (lower.includes("hola") || lower.includes("buenas"))
      response = `¡Hola! ${agent.emoji} ¿En qué te puedo ayudar hoy? Puedo orientarte sobre puntos, tu proyecto, validación con usuarios, o la próxima clase.`
    else if (lower.includes("test") || lower.includes("personalidad"))
      response = `El test de personalidad founder tiene 5 etapas. Si lo completás en la Semana 1 recibís +100 pts de regalo. ¿Empezamos con la primera pregunta?`

    // Save to DB
    const { data: saved } = await db.from("agent_messages").insert({
      agent_id: agentId, role: "agent", type: "guidance", content: response,
    }).select().single()

    return NextResponse.json({ content: response, messageId: saved?.id })
  }

  // Real Groq call
  const systemPrompt = `Sos ${agent.name} (${agent.emoji}), el agente personal de ${profile?.name ?? "el pioneer"} en el Bootcamp Argentina.
Tu rol: coach emprendedor proactivo, directo y alentador. Hablás en español rioplatense.
Contexto del pioneer:
- Proyecto: ${project?.name ?? "sin proyecto aún"} — ${project?.problem_statement ?? ""}
- Score: ${profile?.score ?? 0} pts | Nivel: ${profile?.level ?? "EXPLORADOR"}
- Bootcamp: ${edition?.name ?? "Argentina 4.0"}, Semana ${edition?.current_week ?? 1}, Sprint ${edition?.current_sprint_week ?? 1}
- Foco esta semana: ${agent.weekly_focus}
- Reporte vence: domingo de esta semana

Reglas:
- Respuestas concisas (máx 3 párrafos)
- Siempre orientadas a la acción — terminá con una pregunta o próximo paso claro
- Si el usuario pregunta por el test de personalidad: mencioná que tiene 5 etapas y que completarlo en Semana 1 da +100 pts
- No inventés datos del bootcamp que no conocés`

  const groqMessages = [
    { role: "system", content: systemPrompt },
    ...(history ?? []).map(m => ({ role: m.role === "agent" ? "assistant" : "user", content: m.content })),
    { role: "user", content: message },
  ]

  try {
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${GROQ_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: groqMessages,
        max_tokens: 400,
        temperature: 0.7,
      }),
    })

    const groqData = await groqRes.json()

    if (!groqRes.ok) {
      const errMsg = groqData?.error?.message ?? `Groq HTTP ${groqRes.status}`
      console.error("Groq API error:", errMsg, groqData)
      return NextResponse.json({ error: errMsg }, { status: 502 })
    }

    const content = groqData.choices?.[0]?.message?.content
    if (!content) {
      console.error("Groq response missing content:", groqData)
      return NextResponse.json({ error: "Respuesta vacía del modelo" }, { status: 502 })
    }

    const { data: saved } = await db.from("agent_messages").insert({
      agent_id: agentId, role: "agent", type: "guidance", content,
    }).select().single()

    return NextResponse.json({ content, messageId: saved?.id })
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Groq fetch error"
    console.error("Groq fetch threw:", msg)
    return NextResponse.json({ error: msg }, { status: 502 })
  }
}
