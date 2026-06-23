/**
 * Creates the admin user in Supabase Auth + users table.
 * Usage: npx tsx scripts/create-admin.ts
 */

import { createClient } from "@supabase/supabase-js"

const url     = process.env.NEXT_PUBLIC_SUPABASE_URL!
const service = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!url || !service) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
  process.exit(1)
}

const supabase = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } })

const ADMIN_EMAIL    = "dtrejopizzo@gmail.com"
const ADMIN_PASSWORD = "admin3558"

async function main() {
  console.log("Creating admin user...\n")

  // 1. Check if auth user already exists
  const { data: list } = await supabase.auth.admin.listUsers()
  const existing = list?.users.find(u => u.email === ADMIN_EMAIL)

  let userId: string

  if (existing) {
    console.log(`Auth user already exists: ${existing.id}`)
    userId = existing.id
    // Update password just in case
    await supabase.auth.admin.updateUserById(userId, { password: ADMIN_PASSWORD, email_confirm: true })
    console.log("Password updated.")
  } else {
    // Create auth user with confirmed email
    const { data, error } = await supabase.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
    })
    if (error) { console.error("Failed to create auth user:", error.message); process.exit(1) }
    userId = data.user.id
    console.log(`Auth user created: ${userId}`)
  }

  // 2. Upsert users row
  const { error: dbErr } = await supabase.from("users").upsert({
    id: userId,
    email: ADMIN_EMAIL,
    username: "admin",
    name: "Admin",
    role: "admin",
    score: 0,
    streak: 0,
    level: "EXPLORADOR",
    country: "Argentina",
    joined_at: new Date().toISOString(),
    onboarding_completed: true,
    onboarding_step: "done",
    is_solo_founder: false,
    login_streak: 0,
    days_inactive: 0,
    last_login: new Date().toISOString().split("T")[0],
  })

  if (dbErr) {
    console.error("Failed to upsert users row:", dbErr.message)
    process.exit(1)
  }

  console.log("\nAdmin user ready!")
  console.log(`  Email:    ${ADMIN_EMAIL}`)
  console.log(`  Password: ${ADMIN_PASSWORD}`)
  console.log(`  ID:       ${userId}`)
}

main().catch(console.error)
