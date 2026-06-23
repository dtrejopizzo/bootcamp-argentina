"use client"

import { useState, useEffect } from "react"
import { authService, type User } from "@/lib/auth"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { Zap, ChevronRight, Check, User as UserIcon, Users, Search } from "lucide-react"

// ── Pixel Avatar ──────────────────────────────────────────────────────────────
function PixelAvatar({ name, gender }: { name: string; gender?: "M" | "F" }) {
  // Simple deterministic pixel avatar based on first letter + gender
  const colors = gender === "F"
    ? { head: "#F9A8D4", body: "#F472B6", eyes: "#1a1a1a", hair: "#7C3AED" }
    : { head: "#93C5FD", body: "#3B82F6", eyes: "#1a1a1a", hair: "#1E40AF" }

  // 8x8 pixel grid for a simple face
  const grid = [
    [0,0,1,1,1,1,0,0],
    [0,1,1,1,1,1,1,0],
    [0,1,2,1,1,2,1,0],
    [0,1,1,1,1,1,1,0],
    [0,1,1,3,3,1,1,0],
    [0,1,1,1,1,1,1,0],
    [0,0,1,1,1,1,0,0],
    [0,0,4,4,4,4,0,0],
  ]
  // 0=transparent, 1=head, 2=eyes, 3=mouth, 4=body

  const colorMap: Record<number, string> = {
    1: colors.head,
    2: colors.eyes,
    3: "#EF4444",
    4: colors.body,
  }

  const px = 6 // pixel size

  return (
    <div style={{ display: "inline-block", imageRendering: "pixelated" }}>
      <svg width={8 * px} height={8 * px} style={{ display: "block" }}>
        {grid.map((row, y) =>
          row.map((cell, x) =>
            cell !== 0 ? (
              <rect key={`${x}-${y}`} x={x * px} y={y * px} width={px} height={px} fill={colorMap[cell]} />
            ) : null
          )
        )}
      </svg>
    </div>
  )
}

// ── Step 1: Profile ───────────────────────────────────────────────────────────
function ProfileStep({ user, onNext }: { user: User; onNext: (data: Partial<User>) => void }) {
  const [form, setForm] = useState({
    name: user.name || "",
    age: user.age?.toString() || "",
    gender: (user.gender || "") as "" | "M" | "F",
    email: user.email || "",
    phoneCode: "9",
    phoneNumber: "",
    province: "Santa Cruz",
    city: "Pico Truncado",
    school: user.school || "",
  })

  const canContinue = form.name && form.age && form.gender && form.email && form.phoneNumber && form.school

  const handleNext = () => {
    onNext({
      name: form.name,
      age: parseInt(form.age),
      gender: form.gender as "M" | "F",
      email: form.email,
      phone: `+54 ${form.phoneCode} ${form.phoneNumber}`,
      province: form.province,
      city: form.city,
      school: form.school,
    })
  }

  return (
    <div>
      <p className="text-xs font-mono text-zinc-500 tracking-widest mb-1">PASO 1 DE 2</p>
      <h2 className="text-2xl font-bold text-zinc-900 mb-1">Creá tu perfil</h2>
      <p className="text-zinc-500 text-sm mb-6">Contanos quién sos para personalizar tu experiencia en el bootcamp.</p>

      {/* Avatar preview */}
      {form.gender && (
        <div className="flex justify-center mb-6">
          <div className="p-4 text-center" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
            <PixelAvatar name={form.name} gender={form.gender as "M" | "F"} />
            <p className="text-xs text-zinc-500 mt-2 font-mono">Tu avatar pixelado</p>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {/* Name */}
        <div>
          <label className="text-xs font-bold tracking-widest text-zinc-600 block mb-1">NOMBRE COMPLETO *</label>
          <input
            value={form.name}
            onChange={e => setForm({...form, name: e.target.value})}
            placeholder="Tu nombre y apellido"
            className="w-full text-sm px-3 py-2 font-mono"
            style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Age */}
          <div>
            <label className="text-xs font-bold tracking-widest text-zinc-600 block mb-1">EDAD *</label>
            <input
              type="number"
              value={form.age}
              onChange={e => setForm({...form, age: e.target.value})}
              placeholder="18"
              min="14"
              max="80"
              className="w-full text-sm px-3 py-2 font-mono"
              style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }}
            />
          </div>
          {/* Gender */}
          <div>
            <label className="text-xs font-bold tracking-widest text-zinc-600 block mb-1">GÉNERO *</label>
            <div className="flex gap-2">
              {[{ val: "F", label: "Femenino" }, { val: "M", label: "Masculino" }].map(g => (
                <button
                  key={g.val}
                  onClick={() => setForm({...form, gender: g.val as "M" | "F"})}
                  className="flex-1 text-xs font-bold py-2 transition-all"
                  style={{
                    border: "1.5px solid #1a1a1a",
                    background: form.gender === g.val ? "#FCB832" : "transparent",
                    boxShadow: form.gender === g.val ? "2px 2px 0 #1a1a1a" : "none",
                  }}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Email */}
        <div>
          <label className="text-xs font-bold tracking-widest text-zinc-600 block mb-1">EMAIL *</label>
          <input
            type="email"
            value={form.email}
            onChange={e => setForm({...form, email: e.target.value})}
            placeholder="tu@email.com"
            className="w-full text-sm px-3 py-2 font-mono"
            style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }}
          />
        </div>

        {/* Phone */}
        <div>
          <label className="text-xs font-bold tracking-widest text-zinc-600 block mb-1">CELULAR *</label>
          <div className="flex gap-2">
            <span className="text-sm px-3 py-2 font-mono font-bold text-zinc-600" style={{ border: "1.5px solid #1a1a1a", background: "#f0f0f0", whiteSpace: "nowrap" }}>
              +54
            </span>
            <input
              value={form.phoneCode}
              onChange={e => setForm({...form, phoneCode: e.target.value.replace(/\D/g, "")})}
              placeholder="9"
              className="w-12 text-sm px-2 py-2 font-mono text-center"
              style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }}
              maxLength={2}
            />
            <input
              value={form.phoneNumber}
              onChange={e => setForm({...form, phoneNumber: e.target.value.replace(/\D/g, "")})}
              placeholder="297 400-0000 (sin 15)"
              className="flex-1 text-sm px-3 py-2 font-mono"
              style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }}
            />
          </div>
          <p className="text-zinc-400 text-xs mt-1">Código de área sin 0 · número sin el 15</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Province */}
          <div>
            <label className="text-xs font-bold tracking-widest text-zinc-600 block mb-1">PROVINCIA *</label>
            <select
              value={form.province}
              onChange={e => setForm({...form, province: e.target.value})}
              className="w-full text-sm px-3 py-2 font-mono"
              style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }}
            >
              <option value="Santa Cruz">Santa Cruz</option>
            </select>
          </div>
          {/* City */}
          <div>
            <label className="text-xs font-bold tracking-widest text-zinc-600 block mb-1">CIUDAD *</label>
            <select
              value={form.city}
              onChange={e => setForm({...form, city: e.target.value})}
              className="w-full text-sm px-3 py-2 font-mono"
              style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }}
            >
              <option value="Pico Truncado">Pico Truncado</option>
            </select>
          </div>
        </div>

        {/* School */}
        <div>
          <label className="text-xs font-bold tracking-widest text-zinc-600 block mb-1">COLEGIO *</label>
          <select
            value={form.school}
            onChange={e => setForm({...form, school: e.target.value})}
            className="w-full text-sm px-3 py-2 font-mono"
            style={{ border: "1.5px solid #1a1a1a", outline: "none", background: "#fff" }}
          >
            <option value="">Seleccioná tu colegio</option>
            <option value="Escuela N°14">Escuela N°14</option>
            <option value="Sagrada Familia">Sagrada Familia</option>
          </select>
        </div>
      </div>

      <button
        onClick={handleNext}
        disabled={!canContinue}
        className="mt-6 w-full py-3 font-bold text-sm flex items-center justify-center gap-2 transition-all"
        style={{
          border: "2px solid #1a1a1a",
          background: canContinue ? "#FCB832" : "#e5e5e5",
          boxShadow: canContinue ? "4px 4px 0 #1a1a1a" : "none",
          color: canContinue ? "#1a1a1a" : "#9ca3af",
          cursor: canContinue ? "pointer" : "not-allowed",
        }}
      >
        Continuar <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  )
}

// ── Step 2: Role ──────────────────────────────────────────────────────────────
function RoleStep({ onSelect }: { onSelect: (role: "solo" | "create_team" | "explore") => void }) {
  const [selected, setSelected] = useState<"solo" | "create_team" | "explore" | null>(null)

  const options = [
    {
      id: "solo" as const,
      icon: UserIcon,
      color: "#FCB832",
      title: "Solo Founder",
      desc: "Trabajás independiente en tu idea. Tus puntos de proyecto tienen un multiplicador x1.4.",
      tag: "x1.4 bonus",
    },
    {
      id: "create_team" as const,
      icon: Users,
      color: "#F72585",
      title: "Crear un equipo",
      desc: "Invitás a otros pioneers para armar un equipo de 2 a 4 personas y construir juntos.",
      tag: "2-4 miembros",
    },
    {
      id: "explore" as const,
      icon: Search,
      color: "#4CC9F0",
      title: "Explorar equipos",
      desc: "Buscás un equipo que ya está formado y necesita más miembros para sumarte.",
      tag: "buscar equipo",
    },
  ]

  return (
    <div>
      <p className="text-xs font-mono text-zinc-500 tracking-widest mb-1">PASO 2 DE 2</p>
      <h2 className="text-2xl font-bold text-zinc-900 mb-1">¿Cómo querés participar?</h2>
      <p className="text-zinc-500 text-sm mb-6">Podés cambiar esto más adelante desde tu dashboard.</p>

      <div className="space-y-3 mb-6">
        {options.map(opt => (
          <button
            key={opt.id}
            onClick={() => setSelected(opt.id)}
            className="w-full text-left p-4 transition-all"
            style={{
              border: "2px solid #1a1a1a",
              background: selected === opt.id ? opt.color + "30" : "#fff",
              boxShadow: selected === opt.id ? "4px 4px 0 #1a1a1a" : "2px 2px 0 #1a1a1a30",
            }}
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 flex items-center justify-center shrink-0 mt-0.5"
                   style={{ border: "2px solid #1a1a1a", background: selected === opt.id ? opt.color : "#f5f5f5" }}>
                <opt.icon className="h-4 w-4" style={{ color: "#1a1a1a" }} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="font-bold text-zinc-900 text-sm">{opt.title}</span>
                  <span className="text-xs font-bold px-1.5 py-0.5" style={{ border: "1px solid #1a1a1a", background: opt.color + "40", fontSize: "10px" }}>{opt.tag}</span>
                </div>
                <p className="text-zinc-500 text-xs leading-relaxed">{opt.desc}</p>
              </div>
              {selected === opt.id && (
                <div className="w-5 h-5 flex items-center justify-center shrink-0" style={{ background: "#1a1a1a", borderRadius: "50%" }}>
                  <Check className="h-3 w-3 text-white" />
                </div>
              )}
            </div>
          </button>
        ))}
      </div>

      <button
        onClick={() => selected && onSelect(selected)}
        disabled={!selected}
        className="w-full py-3 font-bold text-sm flex items-center justify-center gap-2 transition-all"
        style={{
          border: "2px solid #1a1a1a",
          background: selected ? "#FCB832" : "#e5e5e5",
          boxShadow: selected ? "4px 4px 0 #1a1a1a" : "none",
          color: selected ? "#1a1a1a" : "#9ca3af",
          cursor: selected ? "pointer" : "not-allowed",
        }}
      >
        Entrar al bootcamp <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  )
}

// ── Main Onboarding ───────────────────────────────────────────────────────────
export default function OnboardingPage() {
  const [user, setUser] = useState<User | null>(null)
  const [step, setStep] = useState<1 | 2>(1)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    async function loadUser() {
      // Try Supabase first
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (authUser) {
        const { data: profile } = await supabase.from("users").select("*").eq("id", authUser.id).single()
        if (profile) {
          if (profile.onboarding_completed) { router.push("/dashboard"); return }
          const user: User = {
            id: profile.id, username: profile.username, email: profile.email,
            role: profile.role as "student" | "admin", name: profile.name,
            score: profile.score, streak: profile.streak, level: profile.level,
            joinedAt: profile.joined_at, isSoloFounder: profile.is_solo_founder,
            onboardingCompleted: profile.onboarding_completed,
            lastLogin: profile.last_login, daysInactive: profile.days_inactive,
            loginStreak: profile.login_streak,
          }
          setUser(user)
          return
        }
        // No profile yet — new user who just confirmed email
        // Build a minimal User so onboarding can proceed; profile row created in step 1
        const meta = authUser.user_metadata as { name?: string } | undefined
        const minimalUser: User = {
          id: authUser.id,
          username: authUser.email?.split("@")[0] ?? authUser.id,
          email: authUser.email ?? "",
          role: "student",
          name: meta?.name ?? "",
          score: 0,
          level: "EXPLORADOR",
          onboardingCompleted: false,
          joinedAt: new Date().toISOString(),
          isSoloFounder: false,
          lastLogin: new Date().toISOString(),
          daysInactive: 0,
          loginStreak: 0,
        }
        setUser(minimalUser)
        return
      }
      // Fallback to localStorage
      const currentUser = authService.getCurrentUser()
      if (!currentUser) { router.push("/login"); return }
      if (currentUser.onboardingCompleted) { router.push("/dashboard"); return }
      setUser(currentUser)
    }
    loadUser()
  }, [router]) // eslint-disable-line

  if (!user) return null

  const handleProfileNext = async (data: Partial<User>) => {
    const { data: { user: authUser } } = await supabase.auth.getUser()
    if (authUser) {
      const { upsertProfile } = await import("@/app/actions/auth")
      await upsertProfile({
        id: authUser.id,
        email: authUser.email ?? user!.email,
        username: user!.username,
        name: data.name,
        age: data.age,
        gender: data.gender,
        phone: data.phone,
        province: data.province,
        city: data.city,
        school: data.school,
        onboarding_completed: false,
        onboarding_step: "role",
      })
    } else {
      authService.updateUser(user!.id, { ...data, onboardingStep: "role" })
    }
    setUser(prev => prev ? { ...prev, ...data } : prev)
    setStep(2)
  }

  const handleRoleSelect = async (role: "solo" | "create_team" | "explore") => {
    const { data: { user: authUser } } = await supabase.auth.getUser()
    if (authUser) {
      const { upsertProfile } = await import("@/app/actions/auth")
      const { error } = await upsertProfile({
        id: authUser.id,
        email: authUser.email ?? user!.email,
        username: user!.username,
        name: user!.name,
        is_solo_founder: role === "solo",
        onboarding_completed: true,
        onboarding_step: "done",
      })
      if (error) { console.error("onboarding role error:", error); return }
    } else {
      authService.updateUser(user!.id, { isSoloFounder: role === "solo", onboardingCompleted: true, onboardingStep: "done" })
    }
    router.push("/dashboard")
  }

  return (
    <div className="min-h-screen font-mono flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 flex items-center justify-center" style={{ border: "2px solid #1a1a1a", background: "#FCB832", boxShadow: "3px 3px 0 #1a1a1a" }}>
            <Zap className="h-4 w-4" style={{ color: "#1a1a1a" }} />
          </div>
          <span className="font-bold text-zinc-900 text-sm tracking-widest">BOOTCAMP ARGENTINA</span>
        </div>

        {/* Progress bar */}
        <div className="flex gap-2 mb-8">
          {[1, 2].map(s => (
            <div
              key={s}
              className="h-1.5 flex-1"
              style={{ background: s <= step ? "#FCB832" : "#e5e5e5", border: "1px solid #1a1a1a20" }}
            />
          ))}
        </div>

        {/* Card */}
        <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "6px 6px 0 #1a1a1a", padding: "2rem" }}>
          {step === 1 && <ProfileStep user={user} onNext={handleProfileNext} />}
          {step === 2 && <RoleStep onSelect={handleRoleSelect} />}
        </div>

        {/* Back link */}
        {step === 2 && (
          <button onClick={() => setStep(1)} className="mt-4 text-zinc-400 text-xs hover:text-zinc-700 transition-colors">
            ← Volver al perfil
          </button>
        )}
      </div>
    </div>
  )
}
