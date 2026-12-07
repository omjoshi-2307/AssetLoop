import { Link } from 'react-router-dom'
import { AssetLoopBrand } from '@/components/brand/AssetLoopBrand'

/** Quiet workspace footer that anchors the brand without competing with page content. */
export function AppFooter() {
  return (
    <footer className="mt-auto border-t border-[#2b2b2b]/15 bg-[#e6e6e6]">
      <div className="mx-auto flex w-full max-w-[1480px] flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 xl:px-10">
        <Link to="/app" aria-label="AssetLoop workspace home" className="w-fit">
          <AssetLoopBrand size="sm" />
        </Link>
        <p className="text-[11px] text-[#2b2b2b]">
          Business asset utilization, made more practical.
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-[#2b2b2b]">
          <span>Workspace preview</span>
          <span className="hidden size-1 rounded-full bg-[#2b2b2b]/40 sm:block" />
          <span>© {new Date().getFullYear()} AssetLoop</span>
        </div>
      </div>
    </footer>
  )
}
