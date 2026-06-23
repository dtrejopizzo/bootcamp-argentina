"use client"

import Link from "next/link"
import { ArrowLeft, Clock } from "lucide-react"

export function ComingSoon({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{ background: "#f5ede0", fontFamily: "var(--font-inter), system-ui, sans-serif" }}
    >
      <div className="max-w-md text-center">
        <div
          className="inline-flex items-center justify-center w-14 h-14 mb-6 rounded-full"
          style={{ background: "#FCB832", border: "2px solid #1a1a1a", boxShadow: "3px 3px 0 #1a1a1a" }}
        >
          <Clock className="h-6 w-6" style={{ color: "#1a1a1a" }} />
        </div>
        <p
          className="text-xs font-mono tracking-[0.22em] uppercase mb-3"
          style={{ color: "#8a7a68" }}
        >
          Próximamente
        </p>
        <h1
          className="font-bold mb-4 leading-tight"
          style={{ color: "#1e1a12", fontSize: "clamp(1.8rem, 4vw, 2.4rem)" }}
        >
          {title}
        </h1>
        <p className="text-sm leading-relaxed mb-8" style={{ color: "#8a7a68" }}>
          {description}
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold px-5 py-3 rounded-md transition-all duration-200 hover:opacity-90 hover:-translate-y-px"
          style={{ background: "#1e1a12", color: "#fff" }}
        >
          <ArrowLeft size={15} /> Volver al inicio
        </Link>
      </div>
    </div>
  )
}
