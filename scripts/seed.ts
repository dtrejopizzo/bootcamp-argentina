/**
 * SEED SCRIPT — Bootcamp Argentina Platform
 *
 * Creates all auth users + DB rows from the mock data.
 * Run ONCE after creating the Supabase project and running SQL migrations.
 *
 * Usage:
 *   npx tsx scripts/seed.ts
 *
 * Requires .env.local with:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 */

import { createClient } from "@supabase/supabase-js"

const url     = process.env.NEXT_PUBLIC_SUPABASE_URL!
const service = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!url || !service) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local")
  process.exit(1)
}

const supabase = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } })

const EDITION_ID = "ed000001-0000-0000-0000-000000000001"

// ── Auth Users to create ──────────────────────────────────────────────────────
const AUTH_USERS = [
  { email: "user@bootcamp.ar",   password: "user123",  username: "user"   },
  { email: "maria@bootcamp.ar",  password: "maria123", username: "maria"  },
  { email: "admin@bootcamp.ar",  password: "admin123", username: "admin"  },
  { email: "ana@bootcamp.ar",    password: "ana123",   username: "ana"    },
  { email: "carlos@bootcamp.ar", password: "carlos123",username: "carlos" },
  { email: "lucas@bootcamp.ar",  password: "lucas123", username: "lucas"  },
  { email: "sofia@bootcamp.ar",  password: "sofia123", username: "sofia"  },
  { email: "diego@bootcamp.ar",  password: "diego123", username: "diego"  },
]

async function main() {
  console.log("🌱 Starting seed...\n")

  // 1. Create auth users + collect UUIDs
  const userMap: Record<string, string> = {}  // username → UUID

  for (const u of AUTH_USERS) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: u.email,
      password: u.password,
      email_confirm: true,
    })
    if (error) {
      if (error.message.includes("already been registered")) {
        // User exists — fetch their UUID
        const { data: list } = await supabase.auth.admin.listUsers()
        const existing = list?.users.find(x => x.email === u.email)
        if (existing) { userMap[u.username] = existing.id; console.log(`  ↩ ${u.username} already exists`) }
      } else {
        console.error(`  ✗ Failed to create ${u.username}:`, error.message)
      }
    } else {
      userMap[u.username] = data.user.id
      console.log(`  ✓ Created auth user: ${u.username} (${data.user.id})`)
    }
  }

  const u1 = userMap["user"]
  const u2 = userMap["admin"]
  const u3 = userMap["maria"]
  const u4 = userMap["ana"]
  const u5 = userMap["carlos"]
  const u6 = userMap["lucas"]
  const u7 = userMap["sofia"]
  const u8 = userMap["diego"]

  // 2. Insert profile rows into users table
  const now = new Date().toISOString()
  const profiles = [
    { id: u1, username: "user",   email: "user@bootcamp.ar",   role: "student", name: "Juan Pérez",      score: 1847, level: "BUILDER",  is_solo_founder: true,  onboarding_completed: true, last_login: "2026-04-05", days_inactive: 0, login_streak: 12 },
    { id: u2, username: "admin",  email: "admin@bootcamp.ar",  role: "admin",   name: "Diego Torres",    score: 0,    level: "EXPLORADOR",is_solo_founder: false, onboarding_completed: true, last_login: "2026-04-05", days_inactive: 0, login_streak: 1  },
    { id: u3, username: "maria",  email: "maria@bootcamp.ar",  role: "student", name: "María González",  score: 2340, level: "BUILDER",  is_solo_founder: false, onboarding_completed: true, last_login: "2026-04-05", days_inactive: 0, login_streak: 15 },
    { id: u4, username: "ana",    email: "ana@bootcamp.ar",    role: "student", name: "Ana Rodríguez",   score: 980,  level: "PIONEER",  is_solo_founder: true,  onboarding_completed: true, last_login: "2026-04-02", days_inactive: 3, login_streak: 2  },
    { id: u5, username: "carlos", email: "carlos@bootcamp.ar", role: "student", name: "Carlos Mendoza",  score: 1650, level: "BUILDER",  is_solo_founder: false, onboarding_completed: true, last_login: "2026-04-04", days_inactive: 1, login_streak: 8  },
    { id: u6, username: "lucas",  email: "lucas@bootcamp.ar",  role: "student", name: "Lucas Fernández", score: 780,  level: "PIONEER",  is_solo_founder: false, onboarding_completed: true, last_login: "2026-04-03", days_inactive: 2, login_streak: 3  },
    { id: u7, username: "sofia",  email: "sofia@bootcamp.ar",  role: "student", name: "Sofía Castro",    score: 890,  level: "PIONEER",  is_solo_founder: true,  onboarding_completed: true, last_login: "2026-04-03", days_inactive: 2, login_streak: 5  },
    { id: u8, username: "diego",  email: "diego@bootcamp.ar",  role: "student", name: "Diego Martínez",  score: 650,  level: "PIONEER",  is_solo_founder: false, onboarding_completed: true, last_login: "2026-04-03", days_inactive: 2, login_streak: 4  },
  ]

  const { error: profilesErr } = await supabase.from("users").upsert(profiles.map(p => ({
    ...p, country: "Argentina", joined_at: "2026-03-01T00:00:00Z",
  })))
  if (profilesErr) console.error("✗ users:", profilesErr.message)
  else console.log("✓ Inserted user profiles")

  // 3. Teams
  const teamT1 = "a1000000-0000-0000-0000-000000000001"
  const teamT2 = "a2000000-0000-0000-0000-000000000002"

  const { error: teamsErr } = await supabase.from("teams").upsert([
    { id: teamT1, name: "Tierra Futura",  edition_id: EDITION_ID, leader_id: u3 },
    { id: teamT2, name: "Código Pampa",   edition_id: EDITION_ID, leader_id: u6 },
  ])
  if (teamsErr) console.error("✗ teams:", teamsErr.message)
  else console.log("✓ Inserted teams")

  const { error: membersErr } = await supabase.from("team_members").upsert([
    { team_id: teamT1, user_id: u3 },
    { team_id: teamT1, user_id: u5 },
    { team_id: teamT2, user_id: u6 },
    { team_id: teamT2, user_id: u8 },
  ])
  if (membersErr) console.error("✗ team_members:", membersErr.message)
  else console.log("✓ Inserted team members")

  // 4. Projects
  const pId1 = "b1000000-0000-0000-0000-000000000001"
  const pId2 = "b2000000-0000-0000-0000-000000000002"
  const pId3 = "b3000000-0000-0000-0000-000000000003"

  const { error: projErr } = await supabase.from("projects").upsert([
    {
      id: pId1, user_id: u1, team_id: null, edition_id: EDITION_ID,
      name: "EduConnect", problem_statement: "Estudiantes en zonas rurales no tienen acceso a tutorías de calidad ni material educativo personalizado.",
      solution_idea: "Plataforma de tutorías virtuales con IA que personaliza el contenido al nivel y contexto del estudiante.",
      target_audience: "Estudiantes de secundaria en zonas rurales de Argentina",
      project_url: "https://educonnect-demo.vercel.app", status: "active", is_public: true,
    },
    {
      id: pId2, user_id: null, team_id: teamT1, edition_id: EDITION_ID,
      name: "AgroScan", problem_statement: "Los agricultores no tienen forma rápida de detectar plagas en sus cultivos sin esperar a un agrónomo.",
      solution_idea: "App móvil que usa visión computacional para detectar plagas en tiempo real.",
      target_audience: "Productores agrícolas de la Patagonia",
      project_url: "https://agroscan-app.vercel.app", status: "active", is_public: true,
    },
    {
      id: pId3, user_id: null, team_id: teamT2, edition_id: EDITION_ID,
      name: "TurnoYa", problem_statement: "Los turnos médicos en clínicas pequeñas todavía se gestionan por teléfono.",
      solution_idea: "Sistema de turnos online con recordatorios por WhatsApp.",
      target_audience: "Clínicas y consultorios médicos independientes",
      status: "active", is_public: true,
    },
  ])
  if (projErr) console.error("✗ projects:", projErr.message)
  else console.log("✓ Inserted projects")

  // 5. Link project_id + team_id on users
  await supabase.from("users").update({ project_id: pId1 }).eq("id", u1)
  await supabase.from("users").update({ team_id: teamT1, project_id: pId2 }).eq("id", u3)
  await supabase.from("users").update({ team_id: teamT1, project_id: pId2 }).eq("id", u5)
  await supabase.from("users").update({ team_id: teamT2, project_id: pId3 }).eq("id", u6)
  await supabase.from("users").update({ team_id: teamT2, project_id: pId3 }).eq("id", u8)
  await supabase.from("teams").update({ project_id: pId2 }).eq("id", teamT1)
  await supabase.from("teams").update({ project_id: pId3 }).eq("id", teamT2)
  console.log("✓ Linked project_id + team_id on users")

  // 6. Weekly Updates
  const { error: updErr } = await supabase.from("weekly_updates").upsert([
    {
      id: "d1000000-0000-0000-0000-000000000001",
      project_id: pId1, user_id: u1, sprint_week: 1,
      building: "Landing page y sistema de autenticación básico",
      accomplished: ["Diseñé la landing page", "Implementé auth con Supabase"],
      next_goals: ["Integrar el sistema de tutorías", "Hacer 5 entrevistas con estudiantes"],
      feedback: "Aprendí que el onboarding tiene que ser más simple",
      project_url: "https://educonnect-demo.vercel.app",
      submitted_at: "2026-03-23T20:00:00Z", is_early_submission: true, votes_received: 28,
    },
    {
      id: "d2000000-0000-0000-0000-000000000002",
      project_id: pId2, user_id: u3, sprint_week: 1,
      building: "Modelo de visión computacional para detección de plagas",
      accomplished: ["Entrené modelo con 500 imágenes", "Accuracy del 78%"],
      next_goals: ["Mejorar dataset", "Conectar con agricultores locales"],
      feedback: "El dataset de imágenes de Patagonia es escaso",
      submitted_at: "2026-03-22T18:00:00Z", is_early_submission: true, votes_received: 35,
    },
  ])
  if (updErr) console.error("✗ weekly_updates:", updErr.message)
  else console.log("✓ Inserted weekly updates")

  // 7. Agents
  const agId1 = "c1000000-0000-0000-0000-000000000001"
  const agId2 = "c2000000-0000-0000-0000-000000000002"
  const agId3 = "c3000000-0000-0000-0000-000000000003"
  const agId4 = "c4000000-0000-0000-0000-000000000004"

  const { error: agentsErr } = await supabase.from("agents").upsert([
    { id: agId1, user_id: u1, animal: "capibara",  color: "turquesa", name: "Capibara Turquesa", emoji: "🦫", weekly_focus: "Validación con usuarios reales", last_checkin: "2026-03-31T09:00:00Z" },
    { id: agId2, user_id: u3, animal: "jaguar",    color: "dorado",   name: "Jaguar Dorado",     emoji: "🐆", weekly_focus: "Conseguir acceso a productores agrícolas", last_checkin: "2026-03-31T09:00:00Z" },
    { id: agId3, user_id: u4, animal: "flamenco",  color: "celeste",  name: "Flamenco Celeste",  emoji: "🦩", weekly_focus: "Retomar ritmo y entregar reporte", last_checkin: "2026-03-30T09:00:00Z" },
    { id: agId4, user_id: u5, animal: "condor",    color: "violeta",  name: "Condor Violeta",    emoji: "🦅", weekly_focus: "Coordinar entrevista con la cooperativa", last_checkin: "2026-04-01T09:00:00Z" },
  ])
  if (agentsErr) console.error("✗ agents:", agentsErr.message)
  else console.log("✓ Inserted agents")

  // 8. Link agent_id on users
  await supabase.from("users").update({ agent_id: agId1 }).eq("id", u1)
  await supabase.from("users").update({ agent_id: agId2 }).eq("id", u3)
  await supabase.from("users").update({ agent_id: agId3 }).eq("id", u4)
  await supabase.from("users").update({ agent_id: agId4 }).eq("id", u5)
  console.log("✓ Linked agent_id on users")

  // 9. Agent messages (key conversation history)
  const { error: msgErr } = await supabase.from("agent_messages").upsert([
    { id: "e1000000-0000-0000-0000-000000000001", agent_id: agId1, role: "agent", type: "checkin",  content: "¡Buen lunes, Pioneer! 🦫 Arrancamos la Semana 4 del bootcamp y el Sprint 2. Esta semana el foco es validación con usuarios reales. EduConnect está tomando forma — ahora necesitamos saber si resuelve el problema real de alguien más que vos. ¿Pudiste avanzar con el prototipo la semana pasada?", created_at: "2026-03-31T09:00:00Z" },
    { id: "e2000000-0000-0000-0000-000000000002", agent_id: agId1, role: "user",  type: "user",     content: "Sí! Tengo algo funcionando. Ahora necesito conseguir usuarios.", created_at: "2026-03-31T10:00:00Z" },
    { id: "e3000000-0000-0000-0000-000000000003", agent_id: agId1, role: "agent", type: "guidance", content: "¡Excelente que tengas algo funcionando! Para llegar a usuarios iniciales con un proyecto educativo, pensá en: 1) Grupos de WhatsApp de padres o docentes, 2) Comunidades de Discord o Slack de educación, 3) Tu propia red. Con 3-5 conversaciones reales ya tenés oro puro para iterar.", created_at: "2026-03-31T11:00:00Z" },
    { id: "e4000000-0000-0000-0000-000000000004", agent_id: agId3, role: "agent", type: "alert",    content: "⚠️ Ana, vi que no entraste a la plataforma en 3 días. El reporte de esta semana vence el domingo 5 de abril. ¿Estás bien? Si necesitás ayuda con algo del proyecto o con la plataforma, acá estoy 🦩", created_at: "2026-04-01T10:00:00Z" },
  ])
  if (msgErr) console.error("✗ agent_messages:", msgErr.message)
  else console.log("✓ Inserted agent messages")

  console.log("\n✅ Seed complete!")
  console.log("\nNext steps:")
  console.log("  1. Copy .env.local.example → .env.local and fill in your Supabase keys")
  console.log("  2. Update app/login/page.tsx to use Supabase email/password auth")
  console.log("  3. Run: npm run dev")
}

main().catch(console.error)
