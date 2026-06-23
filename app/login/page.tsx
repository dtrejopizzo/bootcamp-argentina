"use client"

import type React from "react"
import { useState } from "react"
import { Zap, User, Lock, Mail } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login")
  const [confirmed, setConfirmed] = useState(false)

  const [email,    setEmail]    = useState("")
  const [password, setPassword] = useState("")
  const [name,     setName]     = useState("")
  const [error,    setError]    = useState("")
  const [loading,  setLoading]  = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const doLogin = async (e: string, p: string) => {
    setLoading(true)
    setError("")

    const { data, error: authErr } = await supabase.auth.signInWithPassword({ email: e, password: p })
    if (authErr || !data.user) {
      setError("Usuario o contraseña incorrectos")
      setLoading(false)
      return
    }

    const { data: profile } = await supabase
      .from("users")
      .select("role, onboarding_completed")
      .eq("id", data.user.id)
      .single()

    if (profile?.role === "admin") {
      router.push("/admin")
    } else if (!profile?.onboarding_completed) {
      router.push("/onboarding")
    } else {
      router.push("/dashboard")
    }
  }

  const doRegister = async () => {
    setLoading(true)
    setError("")

    const { data, error: authErr } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    })

    if (authErr) {
      setError(authErr.message)
      setLoading(false)
      return
    }

    // If session is null, Supabase sent a confirmation email
    if (!data.session) {
      setConfirmed(true)
      setLoading(false)
      return
    }

    // Email confirmation disabled — go straight to onboarding
    router.push("/onboarding")
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (mode === "login") doLogin(email, password)
    else doRegister()
  }

  const switchMode = (m: "login" | "register") => {
    setMode(m)
    setError("")
    setConfirmed(false)
    setEmail("")
    setPassword("")
    setName("")
  }

  // ── Email confirmation sent screen ─────────────────────────────────────────
  if (confirmed) {
    return (
      <div className="min-h-screen font-mono flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 mb-6"
               style={{ border: "2px solid #1a1a1a", background: "#FCB832", boxShadow: "4px 4px 0 #1a1a1a" }}>
            <Mail className="h-7 w-7 text-zinc-900" />
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 mb-2">Revisá tu email</h2>
          <p className="text-zinc-500 text-sm mb-6">
            Te enviamos un link de confirmación a <span className="font-bold text-zinc-900">{email}</span>.
            Hacé clic en el link para activar tu cuenta y después ingresá acá.
          </p>
          <button
            onClick={() => switchMode("login")}
            className="text-sm font-bold py-2.5 px-6"
            style={{ border: "1.5px solid #1a1a1a", background: "#FCB832", boxShadow: "2px 2px 0 #1a1a1a" }}
          >
            Ir al login →
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen text-zinc-900 font-mono relative overflow-hidden flex items-center justify-center p-4">
      <div className="relative z-10 w-full max-w-md">
        {/* Branding */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2.5 hover:opacity-80 transition-opacity">
            <div style={{ background: "#FCB832", border: "2px solid #1a1a1a", borderRadius: 0, padding: "6px 8px", boxShadow: "3px 3px 0 #1a1a1a" }}>
              <Zap className="h-5 w-5 text-zinc-900" />
            </div>
            <span className="text-xl font-bold tracking-tight text-zinc-900">BOOTCAMP ARGENTINA</span>
          </Link>
          <p className="text-zinc-500 text-xs mt-2 tracking-widest">ARGENTINA 4.0 INITIATIVE</p>
        </div>

        <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
          {/* Tab switcher */}
          <div className="grid grid-cols-2" style={{ borderBottom: "2px solid #1a1a1a" }}>
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                onClick={() => switchMode(m)}
                className="py-3 text-xs font-bold tracking-widest transition-colors"
                style={{
                  background: mode === m ? "#FCB832" : "#fff",
                  borderRight: m === "login" ? "1px solid #1a1a1a" : undefined,
                  color: "#1a1a1a",
                }}
              >
                {m === "login" ? "INGRESAR" : "CREAR CUENTA"}
              </button>
            ))}
          </div>

          <div className="p-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div className="space-y-1.5">
                  <label className="text-zinc-700 text-xs flex items-center gap-1.5 font-semibold">
                    <User className="h-3 w-3" /> NOMBRE COMPLETO
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full text-sm px-3 py-2 font-mono"
                    style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }}
                    placeholder="Tu nombre"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-zinc-700 text-xs flex items-center gap-1.5 font-semibold">
                  <User className="h-3 w-3" /> EMAIL
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full text-sm px-3 py-2 font-mono"
                  style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }}
                  placeholder="tu@email.com"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-zinc-700 text-xs flex items-center gap-1.5 font-semibold">
                  <Lock className="h-3 w-3" /> CONTRASEÑA
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full text-sm px-3 py-2 font-mono"
                  style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }}
                  placeholder="••••••••"
                  required
                  minLength={mode === "register" ? 6 : undefined}
                />
                {mode === "register" && (
                  <p className="text-zinc-400 text-xs">Mínimo 6 caracteres</p>
                )}
              </div>

              {error && (
                <div className="text-red-600 text-xs text-center p-2" style={{ border: "2px solid #ef4444", boxShadow: "2px 2px 0 #ef4444" }}>
                  ⚠ {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full text-sm font-bold py-2.5"
                style={{ border: "1.5px solid #1a1a1a", background: "#FCB832", boxShadow: "2px 2px 0 #1a1a1a" }}
              >
                {loading
                  ? (mode === "login" ? "AUTENTICANDO..." : "CREANDO CUENTA...")
                  : (mode === "login" ? "INGRESAR →" : "CREAR CUENTA →")}
              </button>
            </form>
          </div>
        </div>

        <div className="text-center mt-6">
          <Link href="/" className="text-zinc-400 text-xs hover:text-zinc-700 transition-colors">
            ← Volver al inicio
          </Link>
        </div>
      </div>
    </div>
  )
}
