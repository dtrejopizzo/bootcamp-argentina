// 8 agentes posibles. Cada user recibe uno al completar onboarding (random uniform).
export const AGENT_POOL = [
  { animal: "Capibara",  color: "Turquesa", emoji: "🦫" },
  { animal: "Jaguar",    color: "Dorado",   emoji: "🐆" },
  { animal: "Flamenco",  color: "Celeste",  emoji: "🦩" },
  { animal: "Condor",    color: "Violeta",  emoji: "🦅" },
  { animal: "Tucan",     color: "Esmeralda", emoji: "🦜" },
  { animal: "Puma",      color: "Naranja",  emoji: "🐱" },
  { animal: "Nutria",    color: "Rosa",     emoji: "🦦" },
  { animal: "Pavo Real", color: "Indigo",   emoji: "🦚" },
] as const

export type AgentArchetype = (typeof AGENT_POOL)[number]

export function pickRandomAgent(): AgentArchetype {
  return AGENT_POOL[Math.floor(Math.random() * AGENT_POOL.length)]
}

export function defaultWeeklyFocus(week: number): string {
  if (week <= 1) return "Conocer la plataforma y arrancar a pensar como emprendedor."
  if (week === 2) return "Identificar problemas reales que valga la pena resolver."
  if (week === 3) return "Definir tu equipo (o ir solo) y arrancar el sprint."
  if (week === 4) return "Validar tu idea con al menos 3 usuarios reales."
  if (week === 5) return "Construir la primera versión funcional, aunque sea fea."
  if (week === 6) return "Iterar con feedback de usuarios — escuchá más de lo que hablás."
  if (week === 7) return "Definir métricas claras y medir lo que importa."
  if (week === 8) return "Refinar tu pitch y tu producto."
  if (week === 9) return "Preparar el demo final."
  return "¡Llegó el demo day! Mostrá lo que construiste."
}
