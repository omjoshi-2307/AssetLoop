import { ArrowUpRight, CircleHelp, Package, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-5 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl">
        <p className="editorial-eyebrow">{eyebrow}</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-foreground sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  )
}

export function Field({
  label,
  children,
  error,
  errorId,
}: {
  label: string
  children: ReactNode
  error?: string
  errorId?: string
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
      {label}
      {children}
      {error ? (
        <span id={errorId} className="text-[11px] font-medium normal-case tracking-normal text-foreground" role="alert" aria-live="polite">
          {error}
        </span>
      ) : null}
    </label>
  )
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-lg border border-border bg-secondary/35 p-4 text-xs leading-6 text-muted-foreground">
      <CircleHelp className="mt-1 size-4 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}

export function Empty({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center rounded-lg border border-dashed border-border px-5 py-10 text-center">
      <Package className="size-6 text-muted-foreground" aria-hidden="true" />
      <h3 className="mt-4 text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-2 max-w-md text-xs leading-6 text-muted-foreground">{detail}</p>
    </div>
  )
}

export function Status({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-border bg-secondary/45 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
      {children}
    </span>
  )
}

export function LocalDataNote() {
  return (
    <p className="text-[10px] leading-5 text-muted-foreground">
      Requirements, requests and booking workspace details are cached in this browser. Published listings are shared through the database.
    </p>
  )
}

export function MetricCard({
  label,
  value,
  description,
  href,
  icon: Icon,
}: {
  label: string
  value: number | string
  description: string
  href: string
  icon: LucideIcon
}) {
  return (
    <Link
      to={href}
      className="surface-panel group flex min-h-40 flex-col justify-between p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">{label}</span>
        <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-foreground">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-5 flex items-end justify-between gap-3">
        <div>
          <p className="text-3xl font-semibold tracking-[-0.055em] text-foreground tabular-nums">{value}</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
        </div>
        <ArrowUpRight className="mb-1 size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
      </div>
    </Link>
  )
}
