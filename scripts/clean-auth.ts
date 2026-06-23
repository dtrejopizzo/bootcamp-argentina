/**
 * Borra los auth users que quedaron (excepto admin).
 * Correr DESPUÉS de ejecutar el SQL en Supabase Dashboard.
 * Usage: npx tsx scripts/clean-auth.ts
 */

import { createClient } from "@supabase/supabase-js"

const url     = process.env.NEXT_PUBLIC_SUPABASE_URL!
const service = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabase = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } })

async function main() {
  console.log("🗑  Borrando auth users...\n")

  const { data: list } = await supabase.auth.admin.listUsers()
  const nonAdmins = (list?.users ?? []).filter(u => u.email !== "admin@bootcamp.ar")

  if (nonAdmins.length === 0) {
    console.log("✅ No hay auth users para borrar.")
    return
  }

  for (const u of nonAdmins) {
    await new Promise(r => setTimeout(r, 400))
    const { error } = await supabase.auth.admin.deleteUser(u.id)
    if (error) console.error(`✗ ${u.email}:`, error.message)
    else console.log(`✓ ${u.email} borrado`)
  }

  console.log("\n✅ Listo. Solo queda admin@bootcamp.ar")
}

main().catch(console.error)
