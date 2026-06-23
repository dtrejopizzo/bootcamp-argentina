"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, BookOpen, Clock, ExternalLink, Play, Plus, Trash2, Video } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { AppNavBar } from "@/components/AppNavBar"
import type { DBClass, DBUser } from "@/lib/supabase/types"

type ClassNote = {
  id: string
  class_id: string
  title: string
  content: string | null
  links: { title: string; url: string }[] | null
  order: number
}

function getDriveEmbedUrl(driveId: string) {
  return `https://drive.google.com/file/d/${driveId}/preview`
}

const CAT_COLOR: Record<string, string> = {
  entrepreneurship: "#FCB832",
  technology: "#4CC9F0",
  "soft-skills": "#B388FF",
  communication: "#F72585",
}

export default function ClassPage() {
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const [profile, setProfile] = useState<DBUser | null>(null)
  const [cls, setCls] = useState<DBClass | null>(null)
  const [notes, setNotes] = useState<ClassNote[]>([])
  const [loading, setLoading] = useState(true)

  // admin add-note state
  const [newNote, setNewNote] = useState({ title: "", content: "" })
  const [savingNote, setSavingNote] = useState(false)
  const [recordingDriveInput, setRecordingDriveInput] = useState("")

  const reload = async () => {
    const db = createClient()
    const { data: c } = await db.from("classes").select("*").eq("id", params.id).maybeSingle()
    setCls(c ?? null)
    if (c) {
      const { data: ns } = await db.from("class_notes").select("*").eq("class_id", c.id).order("order", { ascending: true })
      setNotes((ns ?? []) as unknown as ClassNote[])
    }
  }

  useEffect(() => {
    const db = createClient()
    let cancelled = false

    async function load() {
      const { data: { user: authUser } } = await db.auth.getUser()
      if (!authUser) { router.push("/login"); return }
      const { data: prof } = await db.from("users").select("*").eq("id", authUser.id).single()
      if (cancelled) return
      setProfile(prof ?? null)
      await reload()
      if (!cancelled) setLoading(false)
    }
    load()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id, router])

  const isAdmin = profile?.role === "admin"

  const handleAddNote = async () => {
    if (!cls || !newNote.title) return
    setSavingNote(true)
    const db = createClient()
    await db.from("class_notes").insert({
      class_id: cls.id,
      title: newNote.title,
      content: newNote.content || null,
      links: [] as any,
      order: notes.length + 1,
    })
    setSavingNote(false)
    setNewNote({ title: "", content: "" })
    await reload()
  }

  const handleDeleteNote = async (noteId: string) => {
    const db = createClient()
    await db.from("class_notes").delete().eq("id", noteId)
    await reload()
  }

  const handleSaveDriveId = async () => {
    if (!cls || !recordingDriveInput.trim()) return
    const db = createClient()
    await db.from("classes").update({ recording_drive_id: recordingDriveInput.trim() }).eq("id", cls.id)
    setRecordingDriveInput("")
    await reload()
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-zinc-400 text-sm font-mono animate-pulse">Cargando clase...</div>
  }
  if (!cls) {
    return (
      <div className="min-h-screen flex items-center justify-center font-mono">
        <div className="text-center">
          <p className="text-zinc-500 text-sm mb-4">Clase no encontrada</p>
          <Link href="/dashboard"><button className="text-xs font-bold px-4 py-2"
                style={{ border: "1.5px solid #1a1a1a", background: "#FCB832", boxShadow: "2px 2px 0 #1a1a1a" }}>Volver</button></Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen text-zinc-900 font-mono">
      <AppNavBar
        user={profile ? ({ name: profile.name, score: profile.score, agentId: undefined } as any) : null}
        onLogout={async () => { const db = createClient(); await db.auth.signOut(); router.push("/") }}
      />
      <header className="border-b border-zinc-200 bg-white/80">
        <div className="container mx-auto px-4 py-2.5 flex items-center gap-3 max-w-5xl">
          <Link href="/dashboard">
            <button className="p-1.5" style={{ border: "1.5px solid #1a1a1a" }}><ArrowLeft className="h-4 w-4" /></button>
          </Link>
          <div className="flex-1 min-w-0">
            <div className="text-zinc-900 font-bold text-sm truncate">Semana {cls.week} — {cls.title}</div>
            <div className="text-xs text-zinc-500">
              {cls.instructor} · {new Date(cls.date).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })} · {cls.time} hs
            </div>
          </div>
          <span className="text-xs font-bold px-2 py-1"
                style={{ border: "1.5px solid #1a1a1a", background: cls.status === "live" ? "#FBBF24" : cls.status === "completed" ? "#06D6A0" : "#fff" }}>
            {cls.status === "live" ? "🔴 EN VIVO" : cls.status === "completed" ? "COMPLETADA" : "PRÓXIMA"}
          </span>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6 max-w-5xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {cls.status === "upcoming" ? (
              <div className="p-6 text-center" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
                <Clock className="h-10 w-10 text-zinc-300 mx-auto mb-3" />
                <div className="text-zinc-500 text-sm mb-2">Clase programada para el</div>
                <div className="text-zinc-900 font-bold mb-4">
                  {new Date(cls.date).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })} a las {cls.time} hs
                </div>
                <a href={cls.meet_link} target="_blank" rel="noopener noreferrer">
                  <button className="text-xs font-bold px-4 py-2 inline-flex items-center gap-2"
                          style={{ border: "1.5px solid #1a1a1a", background: "#FCB832", boxShadow: "2px 2px 0 #1a1a1a" }}>
                    <Video className="h-3.5 w-3.5" /> UNIRSE AL MEET
                  </button>
                </a>
              </div>
            ) : cls.status === "live" ? (
              <div className="p-6 text-center" style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
                <div className="flex items-center justify-center gap-2 mb-3">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-red-600 font-bold text-sm">CLASE EN VIVO AHORA</span>
                </div>
                <a href={cls.meet_link} target="_blank" rel="noopener noreferrer">
                  <button className="text-base font-bold px-8 py-3 inline-flex items-center gap-2"
                          style={{ border: "1.5px solid #1a1a1a", background: "#FBBF24", boxShadow: "3px 3px 0 #1a1a1a" }}>
                    <Video className="h-5 w-5" /> UNIRSE AHORA
                  </button>
                </a>
              </div>
            ) : (
              <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
                <div className="p-3" style={{ borderBottom: "1.5px solid #1a1a1a" }}>
                  <span className="text-xs font-bold tracking-widest text-zinc-700 flex items-center gap-2">
                    <Play className="h-4 w-4" /> GRABACIÓN
                  </span>
                </div>
                <div className="p-3">
                  {cls.recording_drive_id ? (
                    <div className="aspect-video" style={{ border: "1.5px solid #1a1a1a30" }}>
                      <iframe src={getDriveEmbedUrl(cls.recording_drive_id)} className="w-full h-full" allow="autoplay" title={cls.title} />
                    </div>
                  ) : cls.recording_url ? (
                    <a href={cls.recording_url} target="_blank" rel="noopener noreferrer">
                      <button className="text-xs font-bold px-4 py-2 inline-flex items-center gap-2"
                              style={{ border: "1.5px solid #1a1a1a", background: "#06D6A0", boxShadow: "2px 2px 0 #1a1a1a" }}>
                        <ExternalLink className="h-3.5 w-3.5" /> Abrir grabación
                      </button>
                    </a>
                  ) : (
                    <div className="aspect-video flex items-center justify-center text-zinc-400" style={{ border: "1.5px solid #1a1a1a20", background: "#fafafa" }}>
                      <div className="text-center">
                        <Play className="h-10 w-10 mx-auto mb-2" />
                        <div className="text-sm">Grabación disponible pronto</div>
                      </div>
                    </div>
                  )}
                  {isAdmin && !cls.recording_drive_id && (
                    <div className="mt-4 flex gap-2">
                      <input value={recordingDriveInput} onChange={e => setRecordingDriveInput(e.target.value)}
                             placeholder="Google Drive File ID"
                             className="flex-1 text-xs px-2 py-1.5 font-mono"
                             style={{ border: "1.5px solid #1a1a1a", outline: "none" }} />
                      <button onClick={handleSaveDriveId} className="text-xs font-bold px-3 py-1.5"
                              style={{ border: "1.5px solid #1a1a1a", background: "#FCB832", boxShadow: "2px 2px 0 #1a1a1a" }}>Agregar</button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {cls.week_focus && (
              <div className="p-3" style={{ border: "1.5px solid #1a1a1a20", background: "#fafafa" }}>
                <span className="text-zinc-500 text-xs">Foco de la semana: </span>
                <span className="text-zinc-800 text-xs font-semibold">{cls.week_focus}</span>
              </div>
            )}
          </div>

          <div>
            <div style={{ border: "2px solid #1a1a1a", background: "#fff", boxShadow: "4px 4px 0 #1a1a1a" }}>
              <div className="p-3" style={{ borderBottom: "1.5px solid #1a1a1a", background: (CAT_COLOR[cls.category] ?? "#FCB832") + "20" }}>
                <span className="text-xs font-bold tracking-widest text-zinc-700 flex items-center gap-2">
                  <BookOpen className="h-4 w-4" /> NOTAS Y RECURSOS
                </span>
              </div>
              <div className="p-3 space-y-3">
                {notes.length === 0 && <div className="text-center py-6 text-zinc-400 text-xs">Sin notas aún</div>}
                {notes.map(n => (
                  <div key={n.id} className="p-3" style={{ border: "1.5px solid #1a1a1a20" }}>
                    <div className="flex items-start justify-between mb-2">
                      <div className="text-zinc-900 text-xs font-bold">{n.title}</div>
                      {isAdmin && (
                        <button onClick={() => handleDeleteNote(n.id)} className="text-red-500 hover:text-red-700">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                    {n.content && <p className="text-zinc-600 text-xs leading-relaxed mb-2">{n.content}</p>}
                    {n.links && n.links.length > 0 && (
                      <div className="space-y-1">
                        {n.links.map((l, i) => (
                          <a key={i} href={l.url} target="_blank" rel="noopener noreferrer"
                             className="flex items-center gap-1 text-xs text-zinc-700 hover:underline">
                            <ExternalLink className="h-3 w-3 shrink-0" /> {l.title}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {isAdmin && (
                  <div className="pt-3 space-y-2" style={{ borderTop: "1.5px solid #1a1a1a20" }}>
                    <div className="text-zinc-500 text-xs font-bold tracking-widest flex items-center gap-1">
                      <Plus className="h-3 w-3" /> AGREGAR NOTA
                    </div>
                    <input value={newNote.title} onChange={e => setNewNote({...newNote, title: e.target.value})}
                           placeholder="Título"
                           className="w-full text-xs px-2 py-1.5 font-mono"
                           style={{ border: "1.5px solid #1a1a1a", outline: "none" }} />
                    <textarea value={newNote.content} onChange={e => setNewNote({...newNote, content: e.target.value})}
                              placeholder="Contenido" rows={2}
                              className="w-full text-xs px-2 py-1.5 font-mono resize-none"
                              style={{ border: "1.5px solid #1a1a1a", outline: "none" }} />
                    <button onClick={handleAddNote} disabled={!newNote.title || savingNote}
                            className="w-full text-xs font-bold py-1.5"
                            style={{ border: "1.5px solid #1a1a1a", background: "#FCB832", boxShadow: "2px 2px 0 #1a1a1a" }}>
                      {savingNote ? "GUARDANDO..." : "Guardar nota"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
