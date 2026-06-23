import { createClient } from "@/lib/supabase/server"

/** Returns the authenticated user's id + role, or null if not signed in. */
export async function getCurrentRole(): Promise<{ id: string; role: "student" | "admin" } | null> {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) return null
  const { data } = await db.from("users").select("role").eq("id", user.id).single()
  return { id: user.id, role: (data?.role as "student" | "admin") ?? "student" }
}

/** Throws if the caller is not an admin. Use at the top of admin-only Server Actions. */
export async function requireAdmin(): Promise<{ id: string }> {
  const me = await getCurrentRole()
  if (!me) throw new Error("UNAUTHORIZED: not signed in")
  if (me.role !== "admin") throw new Error("FORBIDDEN: admin only")
  return { id: me.id }
}

/** Throws if the caller is not signed in. */
export async function requireUser(): Promise<{ id: string; role: "student" | "admin" }> {
  const me = await getCurrentRole()
  if (!me) throw new Error("UNAUTHORIZED: not signed in")
  return me
}

/** Throws if the caller's id does not match the given userId (and they're not admin). */
export async function requireSelfOrAdmin(userId: string): Promise<void> {
  const me = await getCurrentRole()
  if (!me) throw new Error("UNAUTHORIZED: not signed in")
  if (me.id !== userId && me.role !== "admin") throw new Error("FORBIDDEN")
}
