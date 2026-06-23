import { createServerClient } from "@supabase/ssr"
import { type NextRequest, NextResponse } from "next/server"

const PROTECTED_ROUTES   = ["/dashboard", "/onboarding", "/agent", "/voting", "/class"]
const ADMIN_ONLY_ROUTES  = ["/admin"]
const PUBLIC_ONLY_ROUTES = ["/login"]  // redirect to dashboard if already logged in

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  let response = NextResponse.next({ request })

  // Skip static, API, auth callback, files
  if (pathname.startsWith("/_next") || pathname.startsWith("/api") || pathname.startsWith("/auth") || pathname.includes(".")) {
    return response
  }

  const isProtected  = PROTECTED_ROUTES.some(r => pathname.startsWith(r))
  const isAdminOnly  = ADMIN_ONLY_ROUTES.some(r => pathname.startsWith(r))
  const isPublicOnly = PUBLIC_ONLY_ROUTES.some(r => pathname.startsWith(r))

  // Public pages that don't depend on auth state — skip Supabase entirely.
  // Keeps the home, /leaderboard, /community, /coming-soon etc. resilient to network blips.
  if (!isProtected && !isAdminOnly && !isPublicOnly) {
    return response
  }

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY!,
      {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (cookiesToSet) => {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
            response = NextResponse.next({ request })
            cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
          },
        },
      }
    )

    const { data: { user } } = await supabase.auth.getUser()

    // Not logged in → redirect to login for protected/admin routes
    if (!user && (isProtected || isAdminOnly)) {
      return NextResponse.redirect(new URL("/login", request.url))
    }

    if (user) {
      const { data: profile } = await supabase
        .from("users")
        .select("role, onboarding_completed")
        .eq("id", user.id)
        .single()
      const role = profile?.role ?? "student"
      const onboarded = profile?.onboarding_completed ?? false

      if (isPublicOnly) {
        return NextResponse.redirect(new URL(role === "admin" ? "/admin" : "/dashboard", request.url))
      }
      if (isAdminOnly && role !== "admin") {
        return NextResponse.redirect(new URL("/dashboard", request.url))
      }
      if (!isAdminOnly && role === "admin" && pathname.startsWith("/dashboard")) {
        return NextResponse.redirect(new URL("/admin", request.url))
      }
      if (role === "student" && !onboarded && pathname !== "/onboarding" && isProtected) {
        return NextResponse.redirect(new URL("/onboarding", request.url))
      }
    }

    return response
  } catch {
    // Network/Supabase failure: don't crash the page. For protected routes,
    // let the page-level auth checks handle redirect; for everything else, just continue.
    return response
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
