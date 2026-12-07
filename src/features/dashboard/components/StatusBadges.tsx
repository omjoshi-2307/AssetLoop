import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { AssetStatus, AssetWorkflow } from '@/features/dashboard/types'

const WORKFLOW_STYLES: Record<AssetWorkflow, string> = {
  RENT: 'border-[#8db4d6] bg-[#d6e6f2] text-[#334155]',
  SELL: 'border-[#d6e6f2] bg-white text-[#334155]',
  REUSE: 'border-[#8db4d6] bg-[#d6e6f2] text-[#334155]',
}

const STATUS_CONFIG: Record<
  AssetStatus,
  { badgeClass: string; dotClass: string }
> = {
  Available: {
    badgeClass: 'border-[#8db4d6] bg-[#d6e6f2] text-[#334155]',
    dotClass: 'bg-success',
  },
  Rented: {
    badgeClass: 'border-[#8db4d6] bg-[#d6e6f2] text-[#334155]',
    dotClass: 'bg-primary',
  },
  Pending: {
    badgeClass: 'border-[#d6e6f2] bg-white text-[#526b80]',
    dotClass: 'bg-warning',
  },
  Maintenance: {
    badgeClass: 'border-[#d6e6f2] bg-white text-[#526b80]',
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
