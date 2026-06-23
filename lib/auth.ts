"use client"

// ===== TYPES =====

export type BootcampPhase =
  | "discovery_1"     // Semana 1: Plataforma + intro emprendimiento
  | "discovery_2"     // Semana 2: Identificación de problemas
  | "formation"       // Entre clase 2 y clase 3: equipos + project brief
  | "sprint_report"   // Sprint: entrega de reporte abierta
  | "sprint_voting"   // Sprint: votación entre pares
  | "sprint_results"  // Sprint: resultados de la semana
  | "demo_day"        // Semana 10: demo day
  | "completed"       // Bootcamp finalizado

export interface BootcampEdition {
  id: string
  name: string
  editionNumber: number
  status: "draft" | "active" | "completed"
  startDate: string
  description: string
  currentWeek: number        // 1-10 (semana del bootcamp)
  currentSprintWeek: number  // 1-8 (semana del sprint, desde semana 3)
  phase: BootcampPhase
  reportDeadline: string
  votingDeadline: string
}

export interface Agent {
  id: string
  userId: string
  animal: string
  color: string
  name: string               // e.g. "Capibara Turquesa"
  emoji: string
  weeklyFocus: string
  lastCheckIn: string
  messages: AgentMessage[]
}

export interface AgentMessage {
  id: string
  role: "agent" | "user"
  content: string
  createdAt: string
  type: "checkin" | "alert" | "celebration" | "guidance" | "user"
}

export interface AgentWeeklyReport {
  userId: string
  userName: string
  agentName: string
  agentEmoji: string
  sprintWeek: number
  lastAccess: string          // "hoy" | "hace 1 día" | "hace 3 días" etc.
  daysInactive: number
  reportSubmitted: boolean
  votesCompleted: number
  loginStreak: number
  status: "active" | "at_risk" | "inactive"
  agentNote: string
  alerts: string[]
  score: number
  level: string
  projectName: string
  teamName?: string
}

export interface Team {
  id: string
  name: string
  editionId: string
  memberIds: string[]
  leaderId: string
  projectId?: string
  createdAt: string
}

export interface Project {
  id: string
  userId?: string     // solo founder
  teamId?: string     // equipo
  editionId: string
  name: string
  problemStatement: string
  solutionIdea: string
  targetAudience: string
  projectUrl?: string
  githubUrl?: string
  pitchVideoUrl?: string
  status: "active" | "closed" | "community"
  createdAt: string
  closedAt?: string
  isPublic: boolean
  weeklyUpdates: WeeklyUpdate[]
  totalVotesReceived: number
  communityEdition?: string  // nombre de edicion para community projects
}

export interface WeeklyUpdate {
  id: string
  projectId: string
  userId: string
  sprintWeek: number
  building: string
  planned: string[]
  accomplished: string[]
  nextGoals: string[]
  feedback?: string
  projectUrl?: string
  submittedAt: string
  isEarlySubmission: boolean
  updateCount: number
  votesReceived: number
}

export interface User {
  id: string
  username: string
  email: string
  role: "student" | "admin"
  name: string
  age?: number
  gender?: "M" | "F"
  phone?: string
  province?: string
  city?: string
  school?: string
  country?: string
  score: number
  streak: number
  level: string
  joinedAt: string
  agentId?: string
  teamId?: string
  isSoloFounder: boolean
  projectId?: string
  onboardingCompleted: boolean
  onboardingStep?: "profile" | "role" | "done"
  problemStatement?: string
  lastLogin: string
  daysInactive: number
  loginStreak: number
}

export interface ClassNote {
  id: string
  title: string
  content: string
  links: { title: string; url: string }[]
  order: number
}

export interface Class {
  id: string
  editionId: string
  title: string
  description: string
  instructor: string
  week: number
  date: string
  time: string
  category: "entrepreneurship" | "technology" | "soft-skills" | "communication"
  duration: number
  meetLink: string
  recordingDriveId?: string  // Google Drive file ID para embed
  recordingUrl?: string      // direct recording URL
  aiSummary?: string         // AI-generated summary
  presentationUrl?: string   // slides/presentation link
  attachments?: { name: string; url: string }[]
  notes: ClassNote[]
  status: "upcoming" | "live" | "completed"
  weekFocus: string          // tema de la semana
}

export interface Vote {
  id: string
  voterId: string
  updateId: string
  rating: number
  comment?: string
  createdAt: string
}

export interface VotingSession {
  userId: string
  editionId: string
  sprintWeek: number
  assignedUpdateIds: string[]
  completedUpdateIds: string[]
  isCompleted: boolean
}

// ===== CONSTANTS =====

export const POINTS = {
  DAILY_LOGIN: 3,
  CLASS_LIVE: 25,
  CLASS_RECORDING: 15,
  ONBOARDING_COMPLETE: 100,
  PROBLEM_STATEMENT: 75,
  PROJECT_BRIEF: 100,
  WEEKLY_REPORT: 60,
  EARLY_SUBMISSION: 30,
  REPORT_WITH_URL: 20,
  VOTE_CAST: 8,
  VOTES_COMPLETED: 40,
  VOTE_RECEIVED: 5,
  FIVE_STAR_REVIEW: 15,
  TEAM_FORMATION: 50,
  TEAM_ALL_SUBMITTED: 30,
  AGENT_CHECKIN: 5,
  SOLO_MULTIPLIER: 1.4,
}

export const LEVELS = [
  { name: "EXPLORADOR", min: 0, max: 499 },
  { name: "PIONEER", min: 500, max: 1499 },
  { name: "BUILDER", min: 1500, max: 2999 },
  { name: "FOUNDER", min: 3000, max: 4999 },
  { name: "INNOVATOR", min: 5000, max: Infinity },
]

export function getLevel(score: number): string {
  return LEVELS.find((l) => score >= l.min && score <= l.max)?.name ?? "EXPLORADOR"
}

export function getLevelProgress(score: number): number {
  const level = LEVELS.find((l) => score >= l.min && score <= l.max)
  if (!level || level.max === Infinity) return 100
  return Math.round(((score - level.min) / (level.max - level.min)) * 100)
}

// ===== MOCK DATA =====

const bootcampEdition: BootcampEdition = {
  id: "ed1",
  name: "Argentina 4.0 — Cohorte 1",
  editionNumber: 1,
  status: "active",
  startDate: "2026-04-21",   // admin sets this when the bootcamp officially kicks off
  description: "Primera cohorte del programa de emprendimiento e innovación Argentina 4.0",
  currentWeek: 0,
  currentSprintWeek: 0,
  phase: "discovery_1",
  reportDeadline: "2026-04-27T23:59:59",
  votingDeadline: "2026-04-29T23:59:59",
}

const agents: Agent[] = [
  {
    id: "ag1",
    userId: "u1",
    animal: "Capibara",
    color: "Turquesa",
    name: "Capibara Turquesa",
    emoji: "🦫",
    weeklyFocus: "Esta semana el foco es validar tu prototipo con al menos 3 usuarios reales. ¡Salí del editor!",
    lastCheckIn: "2026-03-31T09:00:00",
    messages: [
      {
        id: "m1",
        role: "agent",
        content:
          "¡Buen lunes, Pioneer! 🦫 Arrancamos la Semana 4 del bootcamp y el Sprint 2. Esta semana el foco es **validación con usuarios reales**. EduConnect está tomando forma — ahora necesitamos saber si resuelve el problema real de alguien más que vos. ¿Pudiste avanzar con el prototipo la semana pasada?",
        createdAt: "2026-03-31T09:00:00",
        type: "checkin",
      },
      {
        id: "m2",
        role: "user",
        content: "Sí, tengo algo básico funcionando. Pero no sé cómo llegar a usuarios para probar.",
        createdAt: "2026-03-31T10:30:00",
        type: "user",
      },
      {
        id: "m3",
        role: "agent",
        content:
          "¡Excelente que tengas algo funcionando! Para llegar a usuarios iniciales con un proyecto educativo, pensá en: 1) Grupos de WhatsApp de padres o docentes, 2) Comunidades de Discord o Slack de educación, 3) Tu propia red — ¿tenés amigos o familia que sean docentes o estudiantes? Con 3-5 conversaciones reales ya tenés oro puro para iterar. ¿Querés que armemos un guión de entrevista?",
        createdAt: "2026-03-31T11:00:00",
        type: "guidance",
      },
      {
        id: "m4",
        role: "user",
        content: "Sí, me gustaría tener un guión de entrevista.",
        createdAt: "2026-04-01T09:00:00",
        type: "user",
      },
      {
        id: "m5",
        role: "agent",
        content:
          "Perfecto. Para validar EduConnect, usá estas preguntas:\n\n**1. Contexto** — ¿Con qué frecuencia buscás material de apoyo para aprender algo nuevo?\n**2. Problema** — ¿Qué es lo más frustrante de ese proceso hoy?\n**3. Comportamiento actual** — ¿Qué herramientas usás ahora? ¿Por qué?\n**4. Tu solución** — [Mostrá el prototipo] ¿Qué haría esto por vos?\n**5. Cierre** — ¿Pagarías por algo así? ¿Cuánto?\n\nLo más importante: escuchá más de lo que hablás. ¡Suerte! Y contame cómo te fue 🦫",
        createdAt: "2026-04-01T09:15:00",
        type: "guidance",
      },
    ],
  },
  {
    id: "ag2",
    userId: "u3",
    animal: "Jaguar",
    color: "Dorado",
    name: "Jaguar Dorado",
    emoji: "🐆",
    weeklyFocus: "Coordinar con el equipo para que todos entreguen el reporte antes del jueves.",
    lastCheckIn: "2026-03-31T09:00:00",
    messages: [
      {
        id: "m10",
        role: "agent",
        content:
          "¡Hola Pioneer! 🐆 Semana 4 en marcha. Tu equipo Tierra Futura lo está haciendo muy bien — son el equipo #1 en el ranking esta semana. AgroScan está tomando forma real. Esta semana el foco es validar con agricultores. ¿Tienen acceso a productores para hacer entrevistas?",
        createdAt: "2026-03-31T09:00:00",
        type: "checkin",
      },
      {
        id: "m11",
        role: "user",
        content: "Carlos tiene un contacto en una cooperativa agrícola en Córdoba.",
        createdAt: "2026-03-31T14:00:00",
        type: "user",
      },
      {
        id: "m12",
        role: "agent",
        content:
          "¡Eso es un golazo! Una cooperativa tiene múltiples productores — podría darte acceso a 5-10 usuarios potenciales de una sola vez. Coordiná con Carlos para que arme esa reunión esta semana. Y antes de ir, definan juntos qué quieren aprender: ¿el proceso de detección de plagas hoy, los costos involucrados, qué tecnología usan actualmente? No lleguen a mostrar el producto primero — escuchen el problema primero 🐆",
        createdAt: "2026-03-31T14:30:00",
        type: "guidance",
      },
    ],
  },
  {
    id: "ag3",
    userId: "u4",
    animal: "Flamenco",
    color: "Celeste",
    name: "Flamenco Celeste",
    emoji: "🦩",
    weeklyFocus: "¡Ana, hace 3 días que no ingresás! Tu reporte vence el domingo. ¿Estás bien?",
    lastCheckIn: "2026-03-29T09:00:00",
    messages: [
      {
        id: "m20",
        role: "agent",
        content:
          "¡Hola Ana! 🦩 Arranquemos la semana con energía. MediAgenda tiene un problema muy claro y relevante — eso es la mitad de la batalla ganada. Esta semana: ¿podés hacer al menos 2 entrevistas con pacientes o médicos?",
        createdAt: "2026-03-31T09:00:00",
        type: "checkin",
      },
      {
        id: "m21",
        role: "agent",
        content:
          "⚠️ Ana, vi que no entraste a la plataforma en 3 días. El reporte de esta semana vence el domingo 5 de abril. ¿Estás bien? Si necesitás ayuda con algo del proyecto o con la plataforma, acá estoy 🦩",
        createdAt: "2026-04-01T10:00:00",
        type: "alert",
      },
    ],
  },
  {
    id: "ag4",
    userId: "u5",
    animal: "Condor",
    color: "Violeta",
    name: "Condor Violeta",
    emoji: "🦅",
    weeklyFocus: "Apoyar a Tierra Futura con la validación técnica del módulo de detección de plagas.",
    lastCheckIn: "2026-04-01T09:00:00",
    messages: [
      {
        id: "m30",
        role: "agent",
        content:
          "¡Buen martes, Carlos! 🦅 ¿Pudiste contactar a la cooperativa? María me contó que tenés el contacto. Sería increíble para AgroScan tener feedback directo de productores reales esta semana.",
        createdAt: "2026-04-01T09:00:00",
        type: "checkin",
      },
    ],
  },
]

const teams: Team[] = [
  {
    id: "t1",
    name: "Tierra Futura",
    editionId: "ed1",
    memberIds: ["u3", "u5"],
    leaderId: "u3",
    projectId: "p2",
    createdAt: "2026-03-20T10:00:00",
  },
  {
    id: "t2",
    name: "Código Pampa",
    editionId: "ed1",
    memberIds: ["u6", "u7"],
    leaderId: "u6",
    projectId: "p3",
    createdAt: "2026-03-21T14:00:00",
  },
]

const projects: Project[] = [
  {
    id: "p1",
    userId: "u1",
    editionId: "ed1",
    name: "EduConnect",
    problemStatement: "Estudiantes en zonas rurales no tienen acceso a tutorías de calidad ni material educativo personalizado.",
    solutionIdea: "Plataforma que conecta estudiantes con tutores voluntarios y usa IA para personalizar el contenido de repaso.",
    targetAudience: "Estudiantes secundarios de zonas rurales de Argentina (14-18 años)",
    projectUrl: "https://educonnect-demo.vercel.app",
    githubUrl: "https://github.com/juanperez/educonnect",
    pitchVideoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    status: "active",
    createdAt: "2026-03-24T10:00:00",
    isPublic: false,
    totalVotesReceived: 47,
    weeklyUpdates: [
      {
        id: "wu1",
        projectId: "p1",
        userId: "u1",
        sprintWeek: 1,
        building: "Landing page y sistema de autenticación básico",
        planned: ["Crear landing page", "Implementar login con Google", "Diseñar flujo de onboarding"],
        accomplished: ["Landing page funcionando", "Login con Google implementado", "Base de datos configurada en Supabase"],
        nextGoals: ["Crear módulo de matching tutor-estudiante", "Implementar chat básico", "Diseñar perfil de tutor"],
        feedback: "Me costó más de lo esperado configurar el auth, pero quedó sólido.",
        projectUrl: "https://educonnect-demo.vercel.app",
        submittedAt: "2026-03-27T18:30:00",
        isEarlySubmission: true,
        updateCount: 2,
        votesReceived: 28,
      },
    ],
  },
  {
    id: "p2",
    teamId: "t1",
    editionId: "ed1",
    name: "AgroScan",
    problemStatement: "Pequeños y medianos productores agropecuarios no pueden detectar plagas y enfermedades en sus cultivos a tiempo, generando pérdidas significativas.",
    solutionIdea: "App móvil que usa visión por computadora para detectar plagas en cultivos a partir de fotos tomadas con el celular.",
    targetAudience: "Productores agropecuarios PyME de Argentina con cultivos de soja, maíz y girasol",
    projectUrl: "https://agroscan.vercel.app",
    githubUrl: "https://github.com/tierrafutura/agroscan",
    pitchVideoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    status: "active",
    createdAt: "2026-03-22T10:00:00",
    isPublic: false,
    totalVotesReceived: 63,
    weeklyUpdates: [
      {
        id: "wu2",
        projectId: "p2",
        userId: "u3",
        sprintWeek: 1,
        building: "Modelo de detección de plagas con TensorFlow.js y UI móvil",
        planned: ["Entrenar modelo con dataset de plagas", "Implementar cámara en la app", "Diseñar UI mobile-first"],
        accomplished: ["Modelo entrenado con 89% de precisión", "Captura de foto funcionando", "UI básica completada"],
        nextGoals: ["Mejorar precisión del modelo", "Agregar historial de escaneos", "Integrar recomendaciones de tratamiento"],
        projectUrl: "https://agroscan.vercel.app",
        submittedAt: "2026-03-26T16:00:00",
        isEarlySubmission: true,
        updateCount: 3,
        votesReceived: 38,
      },
    ],
  },
  {
    id: "p3",
    teamId: "t2",
    editionId: "ed1",
    name: "TurnoYa",
    problemStatement: "Los pacientes pierden horas buscando turnos médicos disponibles llamando por teléfono a múltiples clínicas.",
    solutionIdea: "Plataforma web donde los pacientes ven disponibilidad en tiempo real y reservan turnos en múltiples centros médicos de su zona.",
    targetAudience: "Adultos que necesitan turnos médicos especializados en ciudades medianas de Argentina",
    projectUrl: "https://turnoya.vercel.app",
    status: "active",
    createdAt: "2026-03-23T10:00:00",
    isPublic: false,
    totalVotesReceived: 31,
    weeklyUpdates: [
      {
        id: "wu3",
        projectId: "p3",
        userId: "u6",
        sprintWeek: 1,
        building: "Sistema de disponibilidad de turnos y reservas",
        planned: ["Diseñar la base de datos de turnos", "Crear UI de búsqueda", "Implementar reservas"],
        accomplished: ["Base de datos diseñada", "UI de búsqueda básica lista"],
        nextGoals: ["Completar sistema de reservas", "Agregar notificaciones", "Integrar con primer médico piloto"],
        submittedAt: "2026-03-29T20:00:00",
        isEarlySubmission: false,
        updateCount: 1,
        votesReceived: 18,
      },
    ],
  },
  // Proyectos de ediciones anteriores (comunidad)
  {
    id: "cp1",
    userId: "cu1",
    editionId: "community",
    name: "PagoSimple",
    problemStatement: "Los comercios pequeños pierden ventas porque no pueden aceptar pagos digitales fácilmente.",
    solutionIdea: "Link de pago instantáneo para comercios sin necesidad de POS ni cuenta bancaria empresarial.",
    targetAudience: "Comercios informales y emprendedores",
    projectUrl: "https://pagosimple.ar",
    status: "community",
    createdAt: "2025-09-15T10:00:00",
    isPublic: true,
    totalVotesReceived: 142,
    communityEdition: "Cohorte 0 (Beta)",
    weeklyUpdates: [],
  },
  {
    id: "cp2",
    userId: "cu2",
    editionId: "community",
    name: "Campo Digital",
    problemStatement: "Productores rurales aislados sin acceso a información de mercado actualizada.",
    solutionIdea: "App offline-first con precios de mercado, clima y alertas fitosanitarias para zonas rurales sin internet.",
    targetAudience: "Productores rurales en zonas de baja conectividad",
    projectUrl: "https://campodigital.ar",
    status: "community",
    createdAt: "2025-09-20T10:00:00",
    isPublic: true,
    totalVotesReceived: 98,
    communityEdition: "Cohorte 0 (Beta)",
    weeklyUpdates: [],
  },
]

const users: User[] = [
  {
    id: "u1",
    username: "user",
    email: "juan@bootcamp.ar",
    role: "student",
    name: "Juan Pérez",
    age: 22,
    country: "Argentina",
    phone: "+54 9 11 1234-5678",
    score: 1847,
    streak: 3,
    level: "BUILDER",
    joinedAt: "2026-03-10",
    agentId: "ag1",
    isSoloFounder: true,
    projectId: "p1",
    onboardingCompleted: true,
    problemStatement: "Estudiantes rurales sin acceso a tutorías de calidad",
    lastLogin: "2026-04-02",
    daysInactive: 0,
    loginStreak: 5,
  },
  {
    id: "u2",
    username: "admin",
    email: "admin@bootcamp.ar",
    role: "admin",
    name: "Diego Torres",
    score: 0,
    streak: 0,
    level: "ADMIN",
    joinedAt: "2026-03-01",
    isSoloFounder: false,
    onboardingCompleted: true,
    lastLogin: "2026-04-02",
    daysInactive: 0,
    loginStreak: 30,
  },
  {
    id: "u3",
    username: "maria",
    email: "maria@bootcamp.ar",
    role: "student",
    name: "María González",
    age: 24,
    country: "Argentina",
    phone: "+54 9 351 987-6543",
    score: 2340,
    streak: 5,
    level: "BUILDER",
    joinedAt: "2026-03-10",
    agentId: "ag2",
    teamId: "t1",
    isSoloFounder: false,
    projectId: "p2",
    onboardingCompleted: true,
    problemStatement: "Productores chicos no pueden detectar plagas a tiempo",
    lastLogin: "2026-04-01",
    daysInactive: 1,
    loginStreak: 8,
  },
  {
    id: "u4",
    username: "ana",
    email: "ana@bootcamp.ar",
    role: "student",
    name: "Ana Rodríguez",
    age: 21,
    country: "Argentina",
    score: 980,
    streak: 0,
    level: "PIONEER",
    joinedAt: "2026-03-10",
    agentId: "ag3",
    isSoloFounder: true,
    projectId: "p4",
    onboardingCompleted: true,
    problemStatement: "Pacientes pierden horas buscando turnos médicos",
    lastLogin: "2026-03-30",
    daysInactive: 3,
    loginStreak: 0,
  },
  {
    id: "u5",
    username: "carlos",
    email: "carlos@bootcamp.ar",
    role: "student",
    name: "Carlos Mendoza",
    age: 26,
    country: "Argentina",
    score: 1650,
    streak: 4,
    level: "BUILDER",
    joinedAt: "2026-03-10",
    agentId: "ag4",
    teamId: "t1",
    isSoloFounder: false,
    projectId: "p2",
    onboardingCompleted: true,
    lastLogin: "2026-04-02",
    daysInactive: 0,
    loginStreak: 6,
  },
  {
    id: "u6",
    username: "lucas",
    email: "lucas@bootcamp.ar",
    role: "student",
    name: "Lucas Fernández",
    age: 23,
    country: "Argentina",
    score: 780,
    streak: 2,
    level: "PIONEER",
    joinedAt: "2026-03-10",
    teamId: "t2",
    isSoloFounder: false,
    projectId: "p3",
    onboardingCompleted: true,
    lastLogin: "2026-04-01",
    daysInactive: 1,
    loginStreak: 3,
  },
  {
    id: "u7",
    username: "sofia",
    email: "sofia@bootcamp.ar",
    role: "student",
    name: "Sofía Castro",
    age: 20,
    country: "Argentina",
    score: 890,
    streak: 2,
    level: "PIONEER",
    joinedAt: "2026-03-10",
    isSoloFounder: true,
    onboardingCompleted: true,
    problemStatement: "Falta de espacios de práctica de idiomas para adultos trabajadores",
    lastLogin: "2026-03-31",
    daysInactive: 2,
    loginStreak: 2,
  },
  {
    id: "u8",
    username: "diego",
    email: "diego@bootcamp.ar",
    role: "student",
    name: "Diego Martínez",
    age: 25,
    country: "Argentina",
    score: 650,
    streak: 1,
    level: "PIONEER",
    joinedAt: "2026-03-10",
    teamId: "t2",
    isSoloFounder: false,
    projectId: "p3",
    onboardingCompleted: true,
    lastLogin: "2026-04-01",
    daysInactive: 1,
    loginStreak: 4,
  },
]

const classes: Class[] = [
  {
    id: "c1",
    editionId: "ed1",
    title: "Kickoff: Bienvenidos al Bootcamp",
    description: "Presentación del programa, la plataforma y la comunidad. ¿Qué es vibe coding y por qué es el futuro?",
    instructor: "Diego Torres",
    week: 1,
    date: "2026-03-10",
    time: "18:00",
    category: "entrepreneurship",
    duration: 90,
    meetLink: "https://meet.google.com/abc-defg-hij",
    recordingDriveId: "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs",
    weekFocus: "Onboarding y comunidad",
    notes: [
      {
        id: "n1",
        title: "¿Qué es Vibe Coding?",
        content: "Vibe coding es programar con IA como copiloto. No memorizás — describís, iterás y construís. Herramientas clave: Cursor, Claude, v0.dev, Bolt.new",
        links: [
          { title: "Cursor — Editor con IA", url: "https://cursor.so" },
          { title: "v0.dev — UI con IA", url: "https://v0.dev" },
        ],
        order: 1,
      },
    ],
    status: "completed",
  },
  {
    id: "c2",
    editionId: "ed1",
    title: "Identificación de Problemas Reales",
    description: "Cómo encontrar problemas que vale la pena resolver. Metodología de entrevistas, Problem/Solution fit.",
    instructor: "Diego Torres",
    week: 2,
    date: "2026-03-17",
    time: "18:00",
    category: "entrepreneurship",
    duration: 90,
    meetLink: "https://meet.google.com/abc-defg-hij",
    recordingDriveId: "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs",
    weekFocus: "Problem identification",
    notes: [
      {
        id: "n2",
        title: "El framework del Problema",
        content: "Un buen problema tiene: 1) Es frecuente, 2) Es doloroso, 3) El usuario ya busca solución, 4) Tiene disposición a pagar.",
        links: [
          { title: "The Mom Test — Rob Fitzpatrick", url: "https://momtestbook.com" },
        ],
        order: 1,
      },
    ],
    status: "completed",
  },
  {
    id: "c3",
    editionId: "ed1",
    title: "¡Arranca el Sprint! Prototipado Rápido",
    description: "Lanzamiento oficial de la competencia. Cómo construir un MVP en días, no meses. Demo de herramientas de vibe coding.",
    instructor: "Diego Torres",
    week: 3,
    date: "2026-03-24",
    time: "18:00",
    category: "technology",
    duration: 90,
    meetLink: "https://meet.google.com/abc-defg-hij",
    recordingDriveId: "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs",
    weekFocus: "Primer prototipo",
    notes: [
      {
        id: "n3",
        title: "MVP: Lo mínimo que valida la hipótesis",
        content: "Tu MVP no tiene que ser perfecto — tiene que ser suficiente para aprender. ¿Qué es lo UNO que necesitás probar?",
        links: [
          { title: "Bolt.new — App completa con IA", url: "https://bolt.new" },
        ],
        order: 1,
      },
    ],
    status: "completed",
  },
  {
    id: "c4",
    editionId: "ed1",
    title: "Validación con Usuarios Reales",
    description: "Cómo hacer entrevistas de usuario efectivas. Interpretar feedback sin sesgarse. Iterar rápido.",
    instructor: "Diego Torres",
    week: 4,
    date: "2026-03-31",
    time: "18:00",
    category: "entrepreneurship",
    duration: 90,
    meetLink: "https://meet.google.com/abc-defg-hij",
    recordingDriveId: "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs",
    weekFocus: "Validación con usuarios",
    notes: [],
    status: "completed",
  },
  {
    id: "c5",
    editionId: "ed1",
    title: "Iteración y Producto: de prototipo a producto",
    description: "Cómo interpretar el feedback y construir la siguiente versión. Métricas que importan en etapa temprana.",
    instructor: "Diego Torres",
    week: 5,
    date: "2026-04-07",
    time: "18:00",
    category: "technology",
    duration: 90,
    meetLink: "https://meet.google.com/abc-defg-hij",
    weekFocus: "Iteración y métricas",
    notes: [],
    status: "upcoming",
  },
  {
    id: "c6",
    editionId: "ed1",
    title: "UX y Design Thinking",
    description: "Diseñar para usuarios reales. Principios de UX, wireframes con IA, accesibilidad.",
    instructor: "Diego Torres",
    week: 6,
    date: "2026-04-14",
    time: "18:00",
    category: "soft-skills",
    duration: 90,
    meetLink: "https://meet.google.com/abc-defg-hij",
    weekFocus: "Experiencia de usuario",
    notes: [],
    status: "upcoming",
  },
  {
    id: "c7",
    editionId: "ed1",
    title: "IA como aliada del emprendedor",
    description: "Casos de uso de IA en productos reales. Cómo integrar APIs de IA sin ser ML engineer.",
    instructor: "Diego Torres",
    week: 7,
    date: "2026-04-21",
    time: "18:00",
    category: "technology",
    duration: 90,
    meetLink: "https://meet.google.com/abc-defg-hij",
    weekFocus: "IA en productos",
    notes: [],
    status: "upcoming",
  },
  {
    id: "c8",
    editionId: "ed1",
    title: "Modelos de Negocio y Monetización",
    description: "¿Cómo vas a ganar dinero? Modelos freemium, SaaS, marketplaces, B2B vs B2C.",
    instructor: "Diego Torres",
    week: 8,
    date: "2026-04-28",
    time: "18:00",
    category: "entrepreneurship",
    duration: 90,
    meetLink: "https://meet.google.com/abc-defg-hij",
    weekFocus: "Modelo de negocio",
    notes: [],
    status: "upcoming",
  },
  {
    id: "c9",
    editionId: "ed1",
    title: "Pitch y Storytelling",
    description: "Cómo contar tu historia de forma que nadie pueda ignorar. Estructura de pitch, demo day prep.",
    instructor: "Diego Torres",
    week: 9,
    date: "2026-05-05",
    time: "18:00",
    category: "communication",
    duration: 90,
    meetLink: "https://meet.google.com/abc-defg-hij",
    weekFocus: "Comunicación y pitch",
    notes: [],
    status: "upcoming",
  },
  {
    id: "c10",
    editionId: "ed1",
    title: "🏆 Demo Day — Cohorte 1",
    description: "Presentación final de proyectos. Cada equipo/founder hace su pitch de 5 minutos. Votación de la comunidad y entrega de reconocimientos.",
    instructor: "Diego Torres",
    week: 10,
    date: "2026-05-12",
    time: "18:00",
    category: "communication",
    duration: 180,
    meetLink: "https://meet.google.com/abc-defg-hij",
    weekFocus: "Demo Day",
    notes: [],
    status: "upcoming",
  },
]

const votingSessions: VotingSession[] = []

const agentWeeklyReports: AgentWeeklyReport[] = [
  {
    userId: "u1",
    userName: "Juan Pérez",
    agentName: "Capibara Turquesa",
    agentEmoji: "🦫",
    sprintWeek: 2,
    lastAccess: "hoy",
    daysInactive: 0,
    reportSubmitted: false,
    votesCompleted: 7,
    loginStreak: 5,
    status: "active",
    agentNote: "Juan está avanzando bien con EduConnect. Esta semana está enfocado en hacer entrevistas de usuario. Tiene energía pero necesita apoyo para salir de la 'zona de confort del código'.",
    alerts: [],
    score: 1847,
    level: "BUILDER",
    projectName: "EduConnect",
  },
  {
    userId: "u3",
    userName: "María González",
    agentName: "Jaguar Dorado",
    agentEmoji: "🐆",
    sprintWeek: 2,
    lastAccess: "hace 1 día",
    daysInactive: 1,
    reportSubmitted: true,
    votesCompleted: 10,
    loginStreak: 8,
    status: "active",
    agentNote: "María es la más activa del bootcamp. Lidera bien al equipo Tierra Futura. AgroScan tiene tracción real — hay un contacto en una cooperativa de Córdoba que puede ser el primer piloto.",
    alerts: [],
    score: 2340,
    level: "BUILDER",
    projectName: "AgroScan",
    teamName: "Tierra Futura",
  },
  {
    userId: "u4",
    userName: "Ana Rodríguez",
    agentName: "Flamenco Celeste",
    agentEmoji: "🦩",
    sprintWeek: 2,
    lastAccess: "hace 3 días",
    daysInactive: 3,
    reportSubmitted: false,
    votesCompleted: 0,
    loginStreak: 0,
    status: "at_risk",
    agentNote: "Ana no ingresa desde el 30/3. Le mandé un mensaje de alerta el 1/4. El proyecto MediAgenda es interesante pero necesita apoyo. Recomiendo que el admin la contacte directamente.",
    alerts: ["Sin acceso por 3+ días", "Reporte pendiente", "Sin votos completados esta semana"],
    score: 980,
    level: "PIONEER",
    projectName: "MediAgenda",
  },
  {
    userId: "u5",
    userName: "Carlos Mendoza",
    agentName: "Condor Violeta",
    agentEmoji: "🦅",
    sprintWeek: 2,
    lastAccess: "hoy",
    daysInactive: 0,
    reportSubmitted: true,
    votesCompleted: 5,
    loginStreak: 6,
    status: "active",
    agentNote: "Carlos está muy enfocado en la parte técnica de AgroScan. Tiene buen ritmo y complementa bien a María. Esta semana está coordinando el contacto con la cooperativa.",
    alerts: [],
    score: 1650,
    level: "BUILDER",
    projectName: "AgroScan",
    teamName: "Tierra Futura",
  },
  {
    userId: "u6",
    userName: "Lucas Fernández",
    agentName: "Puma Naranja",
    agentEmoji: "🐱",
    sprintWeek: 2,
    lastAccess: "hace 1 día",
    daysInactive: 1,
    reportSubmitted: false,
    votesCompleted: 3,
    loginStreak: 3,
    status: "active",
    agentNote: "Lucas está progresando con TurnoYa aunque el ritmo es moderado. El equipo Código Pampa necesita más coordinación — parecen trabajar en silos.",
    alerts: ["Reporte pendiente (vence el domingo)"],
    score: 780,
    level: "PIONEER",
    projectName: "TurnoYa",
    teamName: "Código Pampa",
  },
  {
    userId: "u7",
    userName: "Sofía Castro",
    agentName: "Tucan Esmeralda",
    agentEmoji: "🦜",
    sprintWeek: 2,
    lastAccess: "hace 2 días",
    daysInactive: 2,
    reportSubmitted: false,
    votesCompleted: 1,
    loginStreak: 2,
    status: "at_risk",
    agentNote: "Sofía tiene un proyecto interesante (app de práctica de idiomas) pero no definió el equipo. Trabaja sola y el ritmo bajó esta semana. Podría beneficiarse de un equipo.",
    alerts: ["Sin acceso por 2 días", "Reporte pendiente"],
    score: 890,
    level: "PIONEER",
    projectName: "LinguaLink",
  },
  {
    userId: "u8",
    userName: "Diego Martínez",
    agentName: "Nutria Rosa",
    agentEmoji: "🦦",
    sprintWeek: 2,
    lastAccess: "hace 1 día",
    daysInactive: 1,
    reportSubmitted: false,
    votesCompleted: 4,
    loginStreak: 4,
    status: "active",
    agentNote: "Diego está activo aunque falta el reporte. Contribuye bien al equipo Código Pampa en la parte de diseño. Parece depender mucho de Lucas para las decisiones técnicas.",
    alerts: ["Reporte pendiente (vence el domingo)"],
    score: 650,
    level: "PIONEER",
    projectName: "TurnoYa",
    teamName: "Código Pampa",
  },
]

// ===== SERVICES =====

export const authService = {
  login: (username: string, password: string): User | null => {
    const user = users.find((u) => u.username === username)
    if (user && password === username) {
      if (typeof window !== "undefined") {
        localStorage.setItem("currentUser", JSON.stringify(user))
      }
      return user
    }
    return null
  },

  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("currentUser")
    }
  },

  getCurrentUser: (): User | null => {
    if (typeof window === "undefined") return null
    const stored = localStorage.getItem("currentUser")
    return stored ? JSON.parse(stored) : null
  },

  getUsers: (): User[] => users.filter((u) => u.role === "student"),

  updateUser: (userId: string, updates: Partial<User>): User | null => {
    const index = users.findIndex((u) => u.id === userId)
    if (index !== -1) {
      users[index] = { ...users[index], ...updates }
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("currentUser")
        if (stored) {
          const current = JSON.parse(stored)
          if (current.id === userId) {
            localStorage.setItem("currentUser", JSON.stringify(users[index]))
          }
        }
      }
      return users[index]
    }
    return null
  },
}

export const bootcampService = {
  getActiveEdition: (): BootcampEdition => bootcampEdition,

  getPhaseLabel: (phase: BootcampPhase): string => {
    const labels: Record<BootcampPhase, string> = {
      discovery_1: "Discovery — Semana 1",
      discovery_2: "Discovery — Semana 2",
      formation: "Formación de Equipos",
      sprint_report: "Sprint — Entrega de Reporte",
      sprint_voting: "Sprint — Votación",
      sprint_results: "Sprint — Resultados",
      demo_day: "Demo Day",
      completed: "Finalizado",
    }
    return labels[phase]
  },

  canSubmitReport: (): boolean => {
    const now = new Date()
    const deadline = new Date(bootcampEdition.reportDeadline)
    return now <= deadline && bootcampEdition.phase === "sprint_report"
  },

  canVote: (): boolean => {
    const now = new Date()
    const deadline = new Date(bootcampEdition.votingDeadline)
    return now <= deadline && bootcampEdition.phase === "sprint_voting"
  },

  isEarlySubmission: (): boolean => {
    const now = new Date()
    const thursday = new Date(bootcampEdition.reportDeadline)
    thursday.setDate(thursday.getDate() - 3)
    return now <= thursday
  },

  updatePhase: (phase: BootcampPhase) => {
    bootcampEdition.phase = phase
  },
}

export const teamService = {
  getTeams: (): Team[] => teams,

  getTeam: (teamId: string): Team | undefined => teams.find((t) => t.id === teamId),

  getTeamMembers: (teamId: string): User[] => {
    const team = teams.find((t) => t.id === teamId)
    if (!team) return []
    return users.filter((u) => team.memberIds.includes(u.id))
  },

  getTeamScore: (teamId: string): number => {
    const team = teams.find((t) => t.id === teamId)
    if (!team) return 0
    return users
      .filter((u) => team.memberIds.includes(u.id))
      .reduce((sum, u) => sum + u.score, 0)
  },
}

export const projectService = {
  getProject: (projectId: string): Project | undefined => projects.find((p) => p.id === projectId),

  getProjectByUser: (userId: string): Project | undefined => projects.find((p) => p.userId === userId),

  getProjectByTeam: (teamId: string): Project | undefined => projects.find((p) => p.teamId === teamId),

  getEditionProjects: (editionId: string): Project[] => projects.filter((p) => p.editionId === editionId && p.status !== "community"),

  getCommunityProjects: (): Project[] => projects.filter((p) => p.status === "community"),

  submitWeeklyUpdate: (projectId: string, update: Omit<WeeklyUpdate, "id" | "votesReceived">): WeeklyUpdate | null => {
    const project = projects.find((p) => p.id === projectId)
    if (!project) return null
    const newUpdate: WeeklyUpdate = { ...update, id: Date.now().toString(), votesReceived: 0 }
    project.weeklyUpdates.push(newUpdate)

    // Award points
    const user = users.find((u) => u.id === update.userId)
    if (user) {
      let pts = POINTS.WEEKLY_REPORT
      if (update.isEarlySubmission) pts += POINTS.EARLY_SUBMISSION
      if (update.projectUrl) pts += POINTS.REPORT_WITH_URL
      if (user.isSoloFounder) pts = Math.round(pts * POINTS.SOLO_MULTIPLIER)
      user.score += pts
      user.level = getLevel(user.score)
    }
    return newUpdate
  },
}

export const agentService = {
  getAgent: (agentId: string): Agent | undefined => agents.find((a) => a.id === agentId),

  getAgentByUser: (userId: string): Agent | undefined => agents.find((a) => a.userId === userId),

  getAllAgentReports: (): AgentWeeklyReport[] => agentWeeklyReports,

  sendMessage: (agentId: string, content: string): AgentMessage => {
    const agent = agents.find((a) => a.id === agentId)
    const userMsg: AgentMessage = {
      id: Date.now().toString(),
      role: "user",
      content,
      createdAt: new Date().toISOString(),
      type: "user",
    }
    agent?.messages.push(userMsg)
    return userMsg
  },

  addAgentResponse: (agentId: string, content: string): AgentMessage => {
    const agent = agents.find((a) => a.id === agentId)
    const agentMsg: AgentMessage = {
      id: (Date.now() + 1).toString(),
      role: "agent",
      content,
      createdAt: new Date().toISOString(),
      type: "guidance",
    }
    agent?.messages.push(agentMsg)
    return agentMsg
  },
}

export const classService = {
  getClasses: (): Class[] => classes,

  getClass: (id: string): Class | undefined => classes.find((c) => c.id === id),

  getCompletedClasses: (): Class[] => classes.filter((c) => c.status === "completed"),

  getUpcomingClasses: (): Class[] => classes.filter((c) => c.status !== "completed"),

  updateClass: (classId: string, updates: Partial<Class>): Class | null => {
    const index = classes.findIndex((c) => c.id === classId)
    if (index !== -1) {
      classes[index] = { ...classes[index], ...updates }
      return classes[index]
    }
    return null
  },

  addClassNote: (classId: string, note: Omit<ClassNote, "id">): ClassNote | null => {
    const classIndex = classes.findIndex((c) => c.id === classId)
    if (classIndex !== -1) {
      const newNote: ClassNote = { ...note, id: Date.now().toString() }
      classes[classIndex].notes.push(newNote)
      return newNote
    }
    return null
  },

  updateClassNote: (classId: string, noteId: string, updates: Partial<ClassNote>): ClassNote | null => {
    const classIndex = classes.findIndex((c) => c.id === classId)
    if (classIndex !== -1) {
      const noteIndex = classes[classIndex].notes.findIndex((n) => n.id === noteId)
      if (noteIndex !== -1) {
        classes[classIndex].notes[noteIndex] = { ...classes[classIndex].notes[noteIndex], ...updates }
        return classes[classIndex].notes[noteIndex]
      }
    }
    return null
  },

  deleteClassNote: (classId: string, noteId: string): boolean => {
    const classIndex = classes.findIndex((c) => c.id === classId)
    if (classIndex !== -1) {
      classes[classIndex].notes = classes[classIndex].notes.filter((n) => n.id !== noteId)
      return true
    }
    return false
  },

  addClass: (cls: Omit<Class, "id" | "notes">): Class => {
    const newClass: Class = { ...cls, id: `c${Date.now()}`, notes: [] }
    classes.push(newClass)
    return newClass
  },

  deleteClass: (id: string): boolean => {
    const idx = classes.findIndex(c => c.id === id)
    if (idx !== -1) { classes.splice(idx, 1); return true }
    return false
  },
}

export const votingService = {
  getSession: (userId: string, sprintWeek: number): VotingSession | undefined =>
    votingSessions.find((s) => s.userId === userId && s.sprintWeek === sprintWeek),

  createSession: (userId: string, sprintWeek: number): VotingSession => {
    const allUpdates = projects
      .filter((p) => p.editionId === "ed1" && (p.userId !== userId))
      .flatMap((p) => p.weeklyUpdates.filter((u) => u.sprintWeek === sprintWeek))
    const shuffled = allUpdates.sort(() => 0.5 - Math.random())
    const assigned = shuffled.slice(0, 10).map((u) => u.id)
    const session: VotingSession = {
      userId,
      editionId: "ed1",
      sprintWeek,
      assignedUpdateIds: assigned,
      completedUpdateIds: [],
      isCompleted: false,
    }
    votingSessions.push(session)
    return session
  },

  submitVote: (voterId: string, updateId: string, rating: number, comment?: string): Vote => {
    const vote: Vote = { id: Date.now().toString(), voterId, updateId, rating, comment, createdAt: new Date().toISOString() }
    const session = votingSessions.find((s) => s.userId === voterId)
    if (session) {
      session.completedUpdateIds.push(updateId)
      if (session.completedUpdateIds.length >= session.assignedUpdateIds.length) {
        session.isCompleted = true
        const voter = users.find((u) => u.id === voterId)
        if (voter) voter.score += POINTS.VOTES_COMPLETED
      }
      const voter = users.find((u) => u.id === voterId)
      if (voter) voter.score += POINTS.VOTE_CAST
    }
    return vote
  },

  getUpdatesForVoting: (userId: string, sprintWeek: number): WeeklyUpdate[] => {
    return projects
      .filter((p) => p.editionId === "ed1" && p.userId !== userId)
      .flatMap((p) => p.weeklyUpdates.filter((u) => u.sprintWeek === sprintWeek))
      .sort(() => 0.5 - Math.random())
      .slice(0, 10)
  },
}
