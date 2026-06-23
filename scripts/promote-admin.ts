/**
 * Promote an existing user to admin role, OR create a new admin if they don't exist yet.
 *
 * Usage:
 *   npx tsx scripts/promote-admin.ts <email> [password]
 *
 * If the auth user already exists, only the role is updated.
 * If not, an auth user is created with the given password (default: admin3558).
 */

import { createClient } from "@supabase/supabase-js"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const service = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !service) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env. Source .env.local first or run with `dotenv -e .env.local -- npx tsx ...`.")
  process.exit(1)
}

const email = process.argv[2]
const password = process.argv[3] ?? "admin3558"

if (!email) {
  console.error("Usage: npx tsx scripts/promote-admin.ts <email> [password]")
  process.exit(1)
}

const supabase = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } })

async function main() {
  console.log(`\n→ Promoting ${email} to admin...\n`)

  // 1. Find or create the auth user
  const { data: list, error: listErr } = await supabase.auth.admin.listUsers()
  if (listErr) { console.error("listUsers failed:", listErr.message); process.exit(1) }
  const existing = list.users.find(u => u.email?.toLowerCase() === email.toLowerCase())

  let userId: string
  if (existing) {
    userId = existing.id
    console.log(`✓ Auth user exists: ${userId}`)
    // make sure it's email-confirmed and password works
    await supabase.auth.admin.updateUserById(userId, { password, email_confirm: true })
    console.log(`✓ Password set to: ${password}`)
  } else {
    const { data, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true })
    if (error || !data.user) { console.error("createUser failed:", error?.message); process.exit(1) }
    userId = data.user.id
    console.log(`✓ Created new auth user: ${userId}`)
    console.log(`✓ Password: ${password}`)
  }

  // 2. Upsert users row with role=admin (preserving anything that's already there)
  const { data: existingProfile } = await supabase.from("users").select("*").eq("id", userId).maybeSingle()
  const existingProf = existingProfile as Record<string, unknown> | null

  const profile: Record<string, unknown> = existingProf ? {
    ...existingProf,
    role: "admin",
    onboarding_completed: true,
    onboarding_step: "done",
  } : {
    id: userId,
    email,
    username: email.split("@")[0],
    name: existingProf?.name ?? "Admin",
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
  }

  const { error: upErr } = await supabase.from("users").upsert(profile)
  if (upErr) { console.error("upsert users failed:", upErr.message); process.exit(1) }

  console.log(`✓ users.role = "admin"`)
  console.log(`\n✅ Done! Login at /login with:`)
  console.log(`   Email:    ${email}`)
  console.log(`   Password: ${password}`)
}

main().catch(e => { console.error(e); process.exit(1) })
