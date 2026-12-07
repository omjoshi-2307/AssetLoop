import { ArrowLeft, ArrowUpRight, CircleDashed } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { AppRouteDefinition } from '@/types/navigation'

interface RoutePlaceholderProps {
  route: AppRouteDefinition
  isNotFound?: boolean
}

/**
 * Editorial module landing state used until a real domain workflow is implemented.
 * It deliberately avoids fake records, fake metrics, and developer-facing route metadata.
 */
export function RoutePlaceholder({ route, isNotFound = false }: RoutePlaceholderProps) {
  const Icon = route.icon

  return (
    <div className="mx-auto max-w-4xl">
      <div className="border-b border-[#2b2b2b]/20 pb-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#2b2b2b]">
          AssetLoop / {isNotFound ? 'Navigation' : 'Workspace'}
        </p>
        <div className="mt-5 flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center border border-[#2b2b2b]/20 text-[#0d0d0d]">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold tracking-[-0.045em] text-[#0d0d0d] sm:text-4xl">
              {isNotFound ? 'This page is not available' : route.label}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[#2b2b2b] sm:text-base">
              {isNotFound
                ? 'The address may have changed. Return to your workspace overview to continue.'
                : route.description}
            </p>
          </div>
        </div>
      </div>

      <section className="mt-8 grid gap-6 border-b border-[#2b2b2b]/20 pb-8 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="flex items-start gap-3">
          <CircleDashed className="mt-0.5 size-5 shrink-0 text-[#2b2b2b]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#0d0d0d]">
              {isNotFound ? 'No matching workspace route' : 'This module is being built'}
            </p>
            <p className="mt-1 max-w-xl text-xs leading-6 text-[#2b2b2b] sm:text-sm">
              {isNotFound
                ? 'Choose a destination from the main navigation.'
                : 'The interface will be connected to real AssetLoop workflows before this module is marked available. No sample transactions or fabricated records are shown here.'}
            </p>
          </div>
        </div>
        <Link
          to="/app"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#0d0d0d] px-4 text-xs font-semibold text-[#e6e6e6] transition-colors hover:bg-[#2b2b2b]"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to overview
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </section>

      <p className="mt-5 text-[11px] text-[#2b2b2b]">
        AssetLoop preview · Module availability will be updated as workflows are implemented.
      </p>
    </div>
  )
}
