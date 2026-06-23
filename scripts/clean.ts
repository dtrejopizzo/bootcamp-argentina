/**
 * CLEAN SCRIPT — Bootcamp Argentina Platform
 * Borra todos los datos de la DB excepto el usuario admin.
 * Usage: npx tsx scripts/clean.ts
 */

import { createClient } from "@supabase/supabase-js"

const url     = process.env.NEXT_PUBLIC_SUPABASE_URL!
const service = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!url || !service) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
  process.exit(1)
}

const supabase = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } })

// Matches all rows (no real row has this UUID)
const ZERO = "00000000-0000-0000-0000-000000000000"
const all = () => ({ neq: (col: string) => ZERO })

async function del(table: string) {
  const { error } = await (supabase.from(table) as any).delete().neq("id", ZERO)
  if (error) console.error(`  ✗ ${table}:`, error.message)
  else console.log(`  ✓ ${table} vaciada`)
}

async function nullify(table: string, cols: Record<string, null>) {
  const { error } = await (supabase.from(table) as any).update(cols).neq("id", ZERO)
  if (error) console.error(`  ✗ null ${table}:`, error.message)
}

async function main() {
  console.log("🧹 Limpiando base de datos...\n")

  // 1. Encontrar el admin
  const { data: list } = await supabase.auth.admin.listUsers()
  const adminAuthUser = list?.users.find(u => u.email === "admin@bootcamp.ar")
  if (!adminAuthUser) {
    console.error("✗ No se encontró admin@bootcamp.ar en Auth — abortando")
    process.exit(1)
  }
  console.log(`✓ Admin encontrado: ${adminAuthUser.id}\n`)

  // 2. Nullear todas las FK circulares en orden correcto
  // users referencia agents, projects, teams → nullear primero
  await nullify("users", { agent_id: null, project_id: null, team_id: null })
  // teams referencia projects y users (leader) → nullear
  await nullify("teams", { project_id: null, leader_id: null })
  // projects referencia teams → nullear
  await nullify("projects", { team_id: null })
  console.log("  ✓ FK circulares reseteadas\n")

  // 3. Borrar en orden (de hijos a padres)
  await del("agent_messages")
  await del("agents")
  await del("votes")
  await del("voting_sessions")
  await del("weekly_updates")
  await del("score_events")
  await del("notifications")
  await del("messages")
  await del("conversations")
  await del("class_attachments")
  await del("class_notes")
  await del("team_members")
  await del("teams")      // teams antes de projects
  await del("projects")   // projects después de teams
  await del("classes")

  // 4. Borrar users (excepto admin) — teams.leader_id ya es null
  const { error: usersErr } = await supabase.from("users").delete().neq("id", adminAuthUser.id)
  if (usersErr) console.error("  ✗ users:", usersErr.message)
  else console.log("  ✓ users (excepto admin) borrados")

  // 5. Borrar auth users excepto admin — esperar que la DB los libere
  await new Promise(r => setTimeout(r, 1000))
  const { data: freshList } = await supabase.auth.admin.listUsers()
  const nonAdmins = (freshList?.users ?? []).filter(u => u.email !== "admin@bootcamp.ar")
  console.log(`\n  Borrando ${nonAdmins.length} auth users...`)
  for (const u of nonAdmins) {
    await new Promise(r => setTimeout(r, 400))
    const { error } = await supabase.auth.admin.deleteUser(u.id)
    if (error) console.error(`  ✗ ${u.email}:`, error.message)
    else console.log(`  ✓ ${u.email} borrado`)
  }

  // 6. Resetear perfil admin
  const { error: adminErr } = await supabase.from("users").upsert({
    id: adminAuthUser.id,
    email: "admin@bootcamp.ar",
    username: "admin",
    name: "Admin",
    role: "admin",
    score: 0,
    level: "EXPLORADOR",
    country: "Argentina",
    joined_at: new Date().toISOString(),
    onboarding_completed: true,
    login_streak: 0,
    days_inactive: 0,
    last_login: new Date().toISOString().split("T")[0],
  })
  if (adminErr) console.error("  ✗ admin profile:", adminErr.message)
  else console.log("\n  ✓ Perfil admin OK")

  console.log("\n✅ Limpieza completa!")
  console.log("   Solo queda: admin@bootcamp.ar / admin123")
}

main().catch(console.error)
