import { Link } from 'react-router-dom'
import { AssetLoopBrand } from '@/components/brand/AssetLoopBrand'

/** Quiet workspace footer that anchors the brand without competing with page content. */
export function AppFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 xl:px-10">
        <Link to="/app" aria-label="AssetLoop workspace home" className="w-fit">
          <AssetLoopBrand size="sm" />
        </Link>
        <p className="text-xs text-muted-foreground">
          Business asset utilization, made more practical.
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <span>Workspace preview</span>
          <span className="hidden size-1 rounded-full bg-muted-foreground/40 sm:block" />
          <span>© {new Date().getFullYear()} AssetLoop</span>
        </div>
      </div>
    </footer>
  )
}
