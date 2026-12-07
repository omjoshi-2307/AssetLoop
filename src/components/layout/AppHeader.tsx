import { useState } from 'react'
import {
  Bell,
  Menu,
  Search,
  X,
} from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AssetLoopBrand } from '@/components/brand/AssetLoopBrand'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { APP_ROUTES } from '@/config/navigation'
import { cn } from '@/lib/utils'

interface AppHeaderProps {
  searchQuery: string
  onSearchChange: (value: string) => void
}

/**
 * Brand-led workspace masthead with a dedicated primary navigation row.
 * The navigation moves to a drawer on smaller screens instead of compressing labels.
 */
export function AppHeader({ searchQuery, onSearchChange }: AppHeaderProps) {
  const location = useLocation()
  const activeRoute = APP_ROUTES.find((route) =>
    route.path === '/app'
      ? location.pathname === '/app'
      : location.pathname.startsWith(route.path),
  )
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)

  const searchField = (
    <div className="relative w-full sm:w-64">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#2b2b2b]/70" aria-hidden="true" />
      <input
        type="search"
        value={searchQuery}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Filter overview"
        aria-label="Filter overview data"
        className="h-10 w-full rounded-md border border-[#2b2b2b]/20 bg-[#e6e6e6] pl-9 pr-9 text-sm text-[#0d0d0d] outline-none placeholder:text-[#2b2b2b]/70 focus:border-[#0d0d0d] focus:ring-2 focus:ring-[#0d0d0d]/10"
      />
      {searchQuery && (
        <button
          type="button"
          onClick={() => onSearchChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#2b2b2b] hover:bg-[#2b2b2b]/10"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  )

  return (
    <header className="sticky top-0 z-40 border-b border-[#2b2b2b]/15 bg-[#e6e6e6]">
      <div className="mx-auto flex h-[68px] max-w-[1480px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-4">
          <Sheet>
            <SheetTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-10 shrink-0 border-[#2b2b2b]/20 bg-transparent text-[#0d0d0d] xl:hidden"
                  aria-label="Open workspace navigation"
                />
              }
            >
              <Menu className="size-4" aria-hidden="true" />
            </SheetTrigger>
            <SheetContent side="left" className="w-[min(88vw,340px)] border-r border-[#2b2b2b]/15 bg-[#e6e6e6] p-0 text-[#0d0d0d]">
              <SheetHeader className="border-b border-[#2b2b2b]/15 px-5 py-5">
                <SheetTitle><AssetLoopBrand /></SheetTitle>
                <SheetDescription className="text-[#2b2b2b]">Business workspace navigation</SheetDescription>
              </SheetHeader>
              <nav aria-label="Mobile workspace navigation" className="flex flex-col gap-1 p-4">
                {APP_ROUTES.map((route) => {
                  const Icon = route.icon
                  return (
                    <NavLink
                      key={route.id}
                      to={route.path}
                      end={route.path === '/app'}
                      className={({ isActive }) => cn(
                        'flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium transition-colors',
                        isActive ? 'bg-[#0d0d0d] text-[#e6e6e6]' : 'text-[#2b2b2b] hover:bg-[#2b2b2b]/10 hover:text-[#0d0d0d]',
                      )}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {route.label}
                    </NavLink>
                  )
                })}
              </nav>
            </SheetContent>
          </Sheet>

          <Link to="/app" aria-label="AssetLoop workspace home" className="shrink-0">
            <AssetLoopBrand />
          </Link>
          <span className="hidden h-8 w-px bg-[#2b2b2b]/20 md:block" />
          <div className="hidden min-w-0 md:block">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2b2b2b]/75">Workspace</p>
            <p className="truncate text-sm font-medium text-[#0d0d0d]">{activeRoute?.label ?? 'Overview'}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden lg:block">{searchField}</div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-10 border-[#2b2b2b]/20 bg-transparent text-[#0d0d0d] lg:hidden"
            onClick={() => setMobileSearchOpen((open) => !open)}
            aria-label="Toggle overview search"
          >
            <Search className="size-4" aria-hidden="true" />
          </Button>
          <Popover>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-10 border-[#2b2b2b]/20 bg-transparent text-[#0d0d0d]"
                  aria-label="Open notifications"
                />
              }
            >
              <Bell className="size-4" aria-hidden="true" />
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 border-[#2b2b2b]/15 bg-[#e6e6e6] text-[#0d0d0d]">
              <PopoverHeader>
                <PopoverTitle className="text-sm">Notifications</PopoverTitle>
                <p className="text-xs text-[#2b2b2b]">Workspace updates</p>
              </PopoverHeader>
              <div className="py-6 text-center text-sm text-[#2b2b2b]">
                No notifications yet.
              </div>
            </PopoverContent>
          </Popover>
          <Link
            to="/app/assets"
            className="inline-flex h-10 items-center rounded-md bg-[#0d0d0d] px-4 text-sm font-semibold text-[#e6e6e6] transition-colors hover:bg-[#2b2b2b]"
          >
            <span className="hidden sm:inline">Add an asset</span>
            <span className="sm:hidden">Add</span>
          </Link>
        </div>
      </div>

      {mobileSearchOpen && (
        <div className="border-t border-[#2b2b2b]/15 px-4 py-3 lg:hidden">
          {searchField}
        </div>
      )}

      <div className="hidden border-t border-[#2b2b2b]/10 xl:block">
        <nav aria-label="Primary workspace navigation" className="mx-auto flex h-12 max-w-[1480px] items-stretch gap-1 px-8">
          {APP_ROUTES.map((route) => {
            const Icon = route.icon
            return (
              <NavLink
                key={route.id}
                to={route.path}
                end={route.path === '/app'}
                className={({ isActive }) => cn(
                  'relative inline-flex items-center gap-2 px-3 text-xs font-medium transition-colors',
                  isActive ? 'text-[#0d0d0d]' : 'text-[#2b2b2b]/80 hover:text-[#0d0d0d]',
                  isActive && 'after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] after:bg-[#0d0d0d]',
                )}
              >
                <Icon className="size-3.5" aria-hidden="true" />
                {route.label}
              </NavLink>
            )
          })}
        </nav>
      </div>
    </header>
  )
}
