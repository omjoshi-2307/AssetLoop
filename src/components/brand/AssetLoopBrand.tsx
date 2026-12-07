import { cn } from '@/lib/utils'

interface AssetLoopBrandProps {
  compact?: boolean
  tone?: 'light' | 'dark'
  size?: 'sm' | 'md'
  className?: string
}

/** Shared AssetLoop symbol and wordmark used across public and workspace surfaces. */
export function AssetLoopBrand({
  compact = false,
  tone = 'light',
  size = 'md',
  className,
}: AssetLoopBrandProps) {
  const isDark = tone === 'dark'

  return (
    <div className={cn('flex min-w-0 items-center gap-3', className)}>
      <span
        className={cn(
          'flex shrink-0 items-center justify-center rounded-xl',
          size === 'sm' ? 'size-8' : 'size-9',
          isDark ? 'bg-[#e6e6e6] text-[#0d0d0d]' : 'bg-[#0d0d0d] text-[#e6e6e6]',
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className={size === 'sm' ? 'size-4' : 'size-5'} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 8.5 12 4l8 4.5-8 4.5L4 8.5Z" />
          <path d="M4 12.5 12 17l8-4.5M4 16.5 12 21l8-4.5" />
        </svg>
      </span>
      {!compact && (
        <span className={cn('truncate text-[19px] font-semibold tracking-tight', isDark ? 'text-[#e6e6e6]' : 'text-[#0d0d0d]')}>
          assetloop<span className="text-[#2b2b2b]">.</span>
        </span>
      )}
    </div>
  )
}
