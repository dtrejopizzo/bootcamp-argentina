"use client"

import { useEffect, useState } from "react"
import { LogOut, Zap } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import type { DBAgent } from "@/lib/supabase/types"

const NAV_ITEMS = [
  { href: "/dashboard",   label: "Dashboard",  color: "#FCB832" },
  { href: "/leaderboard", label: "Rankings",   color: "#F72585" },
  { href: "/community",   label: "Comunidad",  color: "#4CC9F0" },
]

export function AppNavBar({
  user,
  onLogout,
  showNav = true,
}: {
  user?: { id?: string; name: string; score: number; agentId?: string } | null
  onLogout?: () => void
  showNav?: boolean
}) {
  const pathname = usePathname()
  const [agent, setAgent] = useState<Pick<DBAgent, "emoji" | "name"> | null>(null)

  // Load agent emoji/name when we have a user id
  useEffect(() => {
    if (!user?.id || !showNav) { setAgent(null); return }
    const db = createClient()
    let cancelled = false
    db.from("agents").select("emoji, name").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => { if (!cancelled) setAgent(data ?? null) })
    return () => { cancelled = true }
  }, [user?.id, showNav])

  const activeColor =
    NAV_ITEMS.find(n => pathname === n.href || (n.href !== "/dashboard" && pathname.startsWith(n.href)))?.color ??
    (pathname === "/agent" ? "#B388FF" : "#FCB832")

  return (
    <header className="sticky top-0 z-50 font-mono"
            style={{ borderBottom: "2px solid #1a1a1a", background: "#FEF6E4" }}>
      <div className="container mx-auto px-4 py-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 flex items-center justify-center shrink-0"
               style={{ background: activeColor, border: "2px solid #1a1a1a", boxShadow: "2px 2px 0 #1a1a1a" }}>
            <Zap className="h-3.5 w-3.5" style={{ color: "#1a1a1a" }} />
          </div>
          <span className="font-bold text-zinc-900 text-xs tracking-widest hidden sm:block">BOOTCAMP ARG</span>
        </div>

        {showNav && (
          <nav className="flex items-center gap-1 flex-1 justify-center">
            {NAV_ITEMS.map(item => {
              const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))
              return (
                <Link key={item.href} href={item.href}>
                  <button className="text-xs font-bold px-3 py-1.5 transition-all"
                          style={{
                            border: "1.5px solid #1a1a1a",
                            background: isActive ? item.color : "transparent",
                            color: "#1a1a1a",
                            boxShadow: isActive ? "2px 2px 0 #1a1a1a" : "none",
                            fontFamily: "var(--font-inter), monospace",
                          }}>
                    {item.label}
                  </button>
                </Link>
              )
            })}
            {agent && (
              <Link href="/agent">
                <button className="text-xs font-bold px-3 py-1.5 transition-all flex items-center gap-1.5"
                        style={{
                          border: "1.5px solid #1a1a1a",
                          background: pathname === "/agent" ? "#B388FF" : "transparent",
                          color: "#1a1a1a",
                          boxShadow: pathname === "/agent" ? "2px 2px 0 #1a1a1a" : "none",
                          fontFamily: "var(--font-inter), monospace",
                        }}>
                  <span>{agent.emoji}</span>
                  <span className="hidden sm:inline">{agent.name.split(" ")[0]}</span>
                </button>
              </Link>
            )}
          </nav>
        )}
        {!showNav && <div className="flex-1" />}

        <div className="flex items-center gap-2 shrink-0">
          {user && (
            <>
              <div className="text-right hidden sm:block">
                <div className="text-zinc-900 text-xs font-bold leading-none mb-0.5">{user.name.split(" ")[0]}</div>
                <div className="text-zinc-500 text-xs leading-none">{user.score.toLocaleString()} pts</div>
              </div>
              {onLogout && (
                <button onClick={onLogout} className="p-1.5"
                        style={{ border: "1.5px solid #1a1a1a", background: "transparent" }}>
                  <LogOut className="h-3.5 w-3.5 text-zinc-700" />
                </button>
              )}
            </>
          )}
          {!user && (
            <Link href="/login">
              <button className="text-xs font-bold px-3 py-1.5"
                      style={{ border: "1.5px solid #1a1a1a", background: "#FCB832", boxShadow: "2px 2px 0 #1a1a1a" }}>
                Ingresar
              </button>
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
