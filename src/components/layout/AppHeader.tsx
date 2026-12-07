import { useState, type KeyboardEvent } from 'react'
import {
  Bell,
  CheckCheck,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import { findRouteByPath } from '@/config/navigation'
import { cn } from '@/lib/utils'

interface DemoNotification {
  readonly id: string
  readonly title: string
  readonly detail: string
  readonly timeAgo: string
  readonly tone: 'primary' | 'teal' | 'warning' | 'success'
  unread: boolean
}

const INITIAL_DEMO_NOTIFICATIONS: DemoNotification[] = [
  {
    id: 'notif-1',
    title: 'Inbound REUSE request received',
    detail: 'Logistics West requested 2x Modular Pallet Racks (AL-8402).',
    timeAgo: '14m ago',
    tone: 'teal',
    unread: true,
  },
  {
    id: 'notif-2',
    title: 'Rental return due tomorrow',
    detail: 'Caterpillar 308 CR Excavator scheduled for Site B check-in.',
    timeAgo: '1h ago',
    tone: 'warning',
    unread: true,
  },
  {
    id: 'notif-3',
    title: 'SmartMatch opportunity (94% fit)',
    detail: 'Idle Atlas Copco Compressor matches Plant 4 maintenance demand.',
    timeAgo: '3h ago',
    tone: 'primary',
    unread: true,
  },
  {
    id: 'notif-4',
    title: 'RENT inspection completed',
    detail: 'Genie GS-2632 Scissor Lift cleared for redeployment.',
    timeAgo: 'Yesterday',
    tone: 'success',
    unread: false,
  },
]

const TONE_DOT_CLASSES: Record<DemoNotification['tone'], string> = {
  primary: 'bg-primary',
  teal: 'bg-teal',
  warning: 'bg-warning',
  success: 'bg-success',
}

interface AppHeaderProps {
  collapsed: boolean
  onToggleCollapse: () => void
  onOpenMobileMenu: () => void
  searchQuery: string
  onSearchChange: (value: string) => void
}

/**
 * Sticky enterprise workspace header with dynamic page title, search, notifications, and profile menu.
 */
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
  const [notifications, setNotifications] = useState<DemoNotification[]>(
    INITIAL_DEMO_NOTIFICATIONS,
  )

  const unreadCount = notifications.filter((item) => item.unread).length

  function handleMarkAllRead() {
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })))
  }

  function handleToggleRead(id: string) {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: false } : item)),
    )
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape' && searchQuery) {
      onSearchChange('')
      return
    }
    if (event.key === 'Enter' && location.pathname !== '/app') {
      navigate('/app')
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Drawer/Sidebar triggers + Dynamic Page Title */}
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onOpenMobileMenu}
            className="shrink-0 lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="size-5" aria-hidden="true" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onToggleCollapse}
            className="hidden shrink-0 text-muted-foreground hover:text-foreground lg:inline-flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="size-4" aria-hidden="true" />
            )}
          </Button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
                {activeRoute?.label ?? 'Page Not Found'}
              </h1>
              <Badge
                variant="outline"
                className="hidden border-border bg-muted/60 text-[11px] font-medium text-muted-foreground sm:inline-flex"
              >
                Preview
              </Badge>
            </div>
            <p className="hidden truncate text-xs text-muted-foreground md:block">
              {activeRoute?.description ??
                'Navigate using the sidebar to explore AssetLoop modules.'}
            </p>
          </div>
        </div>

        {/* Right: Search Field + Notification Popover + Profile Placeholder */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="relative hidden w-56 sm:block md:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Filter assets, SKUs, sites..."
              aria-label="Search dashboard assets and activity"
              className="h-9 bg-background pr-8 pl-8 text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Notifications Popover */}
          <Popover>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="relative size-9 border-border bg-card"
                  aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                />
              }
            >
              <Bell className="size-4 text-foreground" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground tabular-nums">
                  {unreadCount}
                </span>
              )}
            </PopoverTrigger>
            <PopoverContent align="end" sideOffset={8} className="w-80 p-0 sm:w-96">
              <PopoverHeader className="flex-row items-center justify-between border-b border-border px-4 py-3">
                <div>
                  <PopoverTitle className="text-sm font-semibold">
                    Notifications
                  </PopoverTitle>
                  <p className="text-xs text-muted-foreground">
                    Illustrative workflow updates
                  </p>
                </div>
                {unreadCount > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={handleMarkAllRead}
                    className="text-primary hover:text-primary"
                  >
                    <CheckCheck className="size-3.5" aria-hidden="true" />
                    Mark all read
                  </Button>
                )}
              </PopoverHeader>

              <ul className="max-h-72 divide-y divide-border overflow-y-auto">
                {notifications.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleToggleRead(item.id)}
                      className={cn(
                        'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60',
                        item.unread && 'bg-accent/50',
                      )}
                    >
                      <span
                        className={cn(
                          'mt-1.5 size-2 shrink-0 rounded-full',
                          item.unread
                            ? TONE_DOT_CLASSES[item.tone]
                            : 'bg-border',
                        )}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-medium text-foreground">
                            {item.title}
                          </p>
                          <span className="shrink-0 text-[11px] text-muted-foreground">
                            {item.timeAgo}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {item.detail}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>

          {/* Profile Placeholder Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  className="h-9 gap-2.5 rounded-lg px-2 hover:bg-muted"
                  aria-label="Open user profile menu"
                />
              }
            >
              <Avatar size="sm" className="size-7">
                <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
                  EV
                </AvatarFallback>
              </Avatar>
              <div className="hidden text-left md:block">
                <p className="text-xs leading-none font-medium text-foreground">
                  Workspace preview
                </p>
                <p className="mt-0.5 text-[11px] leading-none text-muted-foreground">
                  Fleet Ops Lead
                </p>
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} className="w-60">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      Elena Vance
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] text-muted-foreground"
                    >
                      Placeholder
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[11px] font-normal text-muted-foreground">
                    AssetLoop preview workspace
                  </p>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate('/app/settings')}>
                <Settings className="size-4" aria-hidden="true" />
                Workspace Settings
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate('/app/smartmatch')}>
                <Sparkles className="size-4" aria-hidden="true" />
                SmartMatch Queue
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled>
                <UserCheck className="size-4" aria-hidden="true" />
                Authentication configured next
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Mobile compact search bar */}
      <div className="border-t border-border px-4 py-2 sm:hidden">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Filter assets, SKUs, sites..."
            aria-label="Search dashboard assets and activity"
            className="h-8 bg-background pr-8 pl-8 text-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
