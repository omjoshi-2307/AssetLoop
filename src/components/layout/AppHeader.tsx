import { type KeyboardEvent } from 'react'
import {
  Bell,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Boxes,
  Search,
  Settings,
  X,
} from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import { findRouteByPath } from '@/config/navigation'

interface AppHeaderProps {
  collapsed: boolean
  onToggleCollapse: () => void
  onOpenMobileMenu: () => void
  searchQuery: string
  onSearchChange: (value: string) => void
}

/** Compact, route-aware workspace header with search and quick navigation. */
export function AppHeader({
  collapsed,
  onToggleCollapse,
  onOpenMobileMenu,
  searchQuery,
  onSearchChange,
}: AppHeaderProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const activeRoute = findRouteByPath(location.pathname)

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') onSearchChange('')
    if (event.key === 'Enter' && location.pathname !== '/app') navigate('/app')
  }

  const searchField = (
    <div className="relative w-full sm:w-60 xl:w-72">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input
        type="search"
        value={searchQuery}
        onChange={(event) => onSearchChange(event.target.value)}
        onKeyDown={handleSearchKeyDown}
        placeholder="Filter dashboard data"
        aria-label="Filter dashboard data"
        className="h-9 border-border bg-[#e6e6e6] pl-9 pr-9 text-sm placeholder:text-[#2b2b2b]/70"
      />
      {searchQuery && (
        <button
          type="button"
          onClick={() => onSearchChange('')}
          aria-label="Clear search"
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-[#2b2b2b]/10 hover:text-foreground"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  )

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-[#e6e6e6]/95 backdrop-blur">
      <div className="flex min-h-16 items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Button type="button" variant="ghost" size="icon" onClick={onOpenMobileMenu} className="shrink-0 lg:hidden" aria-label="Open navigation menu">
            <Menu className="size-5" aria-hidden="true" />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" onClick={onToggleCollapse} className="hidden shrink-0 text-muted-foreground hover:text-foreground lg:inline-flex" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-semibold tracking-tight text-[#0d0d0d] sm:text-lg">
                {activeRoute?.label ?? 'Workspace'}
              </h1>
              <Badge variant="outline" className="hidden border-[#2b2b2b]/20 bg-transparent text-[10px] font-medium text-[#2b2b2b] sm:inline-flex">
                Preview
              </Badge>
            </div>
            <p className="hidden truncate text-xs text-[#2b2b2b] md:block">
              {activeRoute?.description ?? 'Explore your AssetLoop workspace.'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden sm:block">{searchField}</div>
          <Button type="button" size="sm" onClick={() => navigate('/app/assets')} className="h-9 gap-1.5 rounded-lg bg-[#0d0d0d] px-3 text-[#e6e6e6] hover:bg-[#2b2b2b]">
            <Boxes className="size-4" aria-hidden="true" />
            <span className="hidden md:inline">My assets</span>
            <span className="md:hidden">Assets</span>
          </Button>
          <Popover>
            <PopoverTrigger
              render={
                <Button type="button" variant="outline" size="icon" className="relative size-9 border-[#2b2b2b]/20 bg-transparent text-[#0d0d0d] hover:bg-[#2b2b2b]/10" aria-label="Open notifications" />
              }
            >
              <Bell className="size-4" aria-hidden="true" />
            </PopoverTrigger>
            <PopoverContent align="end" sideOffset={8} className="w-72 p-0 sm:w-80">
              <PopoverHeader className="border-b border-border px-4 py-3">
                <PopoverTitle className="text-sm font-semibold text-[#0d0d0d]">Notifications</PopoverTitle>
                <p className="text-xs text-muted-foreground">Workspace updates</p>
              </PopoverHeader>
              <div className="px-4 py-8 text-center">
                <span className="mx-auto flex size-9 items-center justify-center rounded-full bg-[#2b2b2b]/[0.08] text-[#0d0d0d]">
                  <Bell className="size-4" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-medium text-[#0d0d0d]">You're all caught up</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">Live notifications will appear here when workspace workflows are connected.</p>
              </div>
            </PopoverContent>
          </Popover>
          <Button type="button" variant="outline" size="icon" onClick={() => navigate('/app/settings')} className="size-9 border-[#2b2b2b]/20 bg-transparent text-[#0d0d0d] hover:bg-[#2b2b2b]/10" aria-label="Workspace settings">
            <Settings className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div className="border-t border-border px-4 py-2 sm:hidden">{searchField}</div>
    </header>
  )
}
