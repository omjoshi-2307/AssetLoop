import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { AssetStatus, AssetWorkflow } from '@/features/dashboard/types'

const WORKFLOW_STYLES: Record<AssetWorkflow, string> = {
  RENT: 'border-[#0f1e3a] bg-[#1e2f4f]/[0.08] text-[#0f1e3a]',
  SELL: 'border-[#1e2f4f]/[0.16] bg-white text-[#0f1e3a]',
  REUSE: 'border-[#0f1e3a] bg-[#1e2f4f]/[0.08] text-[#0f1e3a]',
}

const STATUS_CONFIG: Record<
  AssetStatus,
  { badgeClass: string; dotClass: string }
> = {
  Available: {
    badgeClass: 'border-[#0f1e3a] bg-[#1e2f4f]/[0.08] text-[#0f1e3a]',
    dotClass: 'bg-success',
  },
  Rented: {
    badgeClass: 'border-[#0f1e3a] bg-[#1e2f4f]/[0.08] text-[#0f1e3a]',
    dotClass: 'bg-primary',
  },
  Pending: {
    badgeClass: 'border-[#1e2f4f]/[0.16] bg-white text-[#1e2f4f]',
    dotClass: 'bg-warning',
  },
  Maintenance: {
    badgeClass: 'border-[#1e2f4f]/[0.16] bg-white text-[#1e2f4f]',
    dotClass: 'bg-primary',
  },
}

/**
 * Semantic workflow pill for RENT, SELL, and REUSE flows.
 */
export function WorkflowBadge({
  workflow,
  className,
}: {
  workflow: AssetWorkflow
  className?: string
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'font-semibold tracking-wide',
        WORKFLOW_STYLES[workflow],
        className,
      )}
    >
      {workflow}
    </Badge>
  )
}

/**
 * Semantic status pill with Sapphire & Slate indicator dot.
 */
export function AssetStatusBadge({
  status,
  className,
}: {
  status: AssetStatus
  className?: string
}) {
  const config = STATUS_CONFIG[status]
  return (
    <Badge
      variant="outline"
      className={cn('gap-1.5 font-medium', config.badgeClass, className)}
    >
      <span
        className={cn('size-1.5 rounded-full', config.dotClass)}
        aria-hidden="true"
      />
      {status}
    </Badge>
  )
}
