"use server"

import { createServiceClient } from "@/lib/supabase/server"
import { requireUser } from "@/lib/auth-guards"

function err(e: unknown) { return e instanceof Error ? e.message : String(e) }

/**
 * Close a project. The owner picks a fate:
 *  - "community" → keep public so others can follow updates after the bootcamp
 *  - "archive"   → mark closed (status='closed') as a learning artifact
 */
export async function closeProject(input: {
  projectId: string
  fate: "community" | "archive"
  pitchVideoUrl?: string
  githubUrl?: string
}) {
  let me
  try { me = await requireUser() } catch (e) { return { error: err(e) } }
  const db = createServiceClient()

  const { data: project } = await db.from("projects")
    .select("id, user_id, team_id, edition_id, status").eq("id", input.projectId).single()
  if (!project) return { error: "Proyecto no encontrado" }

  // Authorization: owner (solo) or member (team) or admin
  let allowed = me.role === "admin"
  if (!allowed && project.user_id === me.id) allowed = true
  if (!allowed && project.team_id) {
    const { data: membership } = await db.from("team_members")
      .select("user_id").eq("team_id", project.team_id).eq("user_id", me.id).maybeSingle()
    if (membership) allowed = true
  }
  if (!allowed) return { error: "No tenés permiso para cerrar este proyecto" }

  // Resolve community edition label
  const { data: edition } = await db.from("bootcamp_editions").select("name").eq("id", project.edition_id).single()
  const editionLabel = edition?.name ?? null

  const { error } = await db.from("projects").update({
    status: input.fate,
    is_public: true,
    closed_at: new Date().toISOString(),
    community_edition: input.fate === "community" ? editionLabel : null,
    pitch_video_url: input.pitchVideoUrl ?? null,
    github_url: input.githubUrl ?? null,
  }).eq("id", input.projectId)

  return { error: error?.message ?? null }
}

export async function updateProjectMeta(input: {
  projectId: string
  projectUrl?: string
  githubUrl?: string
  pitchVideoUrl?: string
  solutionIdea?: string
  targetAudience?: string
}) {
  let me
  try { me = await requireUser() } catch (e) { return { error: err(e) } }
  const db = createServiceClient()

  const { data: project } = await db.from("projects").select("id, user_id, team_id").eq("id", input.projectId).single()
  if (!project) return { error: "Proyecto no encontrado" }

  let allowed = me.role === "admin"
  if (!allowed && project.user_id === me.id) allowed = true
  if (!allowed && project.team_id) {
    const { data: membership } = await db.from("team_members")
      .select("user_id").eq("team_id", project.team_id).eq("user_id", me.id).maybeSingle()
    if (membership) allowed = true
  }
  if (!allowed) return { error: "No tenés permiso" }

  const updates: Record<string, string | null> = {}
  if (input.projectUrl !== undefined)    updates.project_url     = input.projectUrl    || null
  if (input.githubUrl !== undefined)     updates.github_url      = input.githubUrl     || null
  if (input.pitchVideoUrl !== undefined) updates.pitch_video_url = input.pitchVideoUrl || null
  if (input.solutionIdea !== undefined)  updates.solution_idea   = input.solutionIdea  || null
  if (input.targetAudience !== undefined) updates.target_audience = input.targetAudience || null

  if (Object.keys(updates).length === 0) return { error: null }

  const { error } = await db.from("projects").update(updates).eq("id", input.projectId)
  return { error: error?.message ?? null }
}
