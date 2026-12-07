import { Building2 } from 'lucide-react'
import { NavLink, useMatch } from 'react-router-dom'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { APP_ROUTES, NAVIGATION_GROUP_LABELS } from '@/config/navigation'
import { cn } from '@/lib/utils'
import type { AppRouteDefinition, NavigationGroup } from '@/types/navigation'

interface AppSidebarProps {
  collapsed: boolean
  mobileOpen: boolean
  onMobileOpenChange: (open: boolean) => void
}

const GROUP_ORDER: readonly NavigationGroup[] = [
  'operations',
  'intelligence',
  'workspace',
]

function BrandLogo({ collapsed }: { collapsed: boolean }) {
  return (
    <div
      className={cn(
        'flex h-16 items-center gap-3 border-b border-sidebar-border px-4',
        collapsed && 'justify-center px-2',
      )}
    >
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3a9 9 0 0 1 7.8 4.5" />
          <path d="M19.8 3.5v4h-4" />
          <path d="M12 21a9 9 0 0 1-7.8-4.5" />
          <path d="M4.2 20.5v-4h4" />
          <rect x="9" y="9" width="6" height="6" rx="1" />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <span className="block truncate text-base font-semibold tracking-tight text-[#0d0d0d]">
            AssetLoop
          </span>
          <p className="truncate text-[11px] font-medium text-sidebar-foreground/65">
            Asset Recovery OS
          </p>
        </div>
      )}
    </div>
  )
}

function SidebarNavItem({
  route,
  collapsed,
  onNavigate,
}: {
  route: AppRouteDefinition
  collapsed: boolean
  onNavigate?: () => void
}) {
  const match = useMatch({ path: route.path, end: route.path === '/app' })
  const isActive = Boolean(match)
  const Icon = route.icon

  const linkClassName = cn(
    'group flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
    collapsed && 'justify-center px-2',
    isActive
      ? 'bg-sidebar-primary text-sidebar-primary-foreground'
      : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
  )

  const linkContent = (
    <>
      <Icon
        className={cn(
          'size-4 shrink-0',
          isActive
            ? 'text-[#e6e6e6]'
            : 'text-sidebar-foreground/70 group-hover:text-[#e6e6e6]',
        )}
        aria-hidden="true"
      />
      {!collapsed && (
        <>
          <span className="flex-1 truncate">{route.label}</span>
          {route.badge && (
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums',
                isActive
                  ? 'bg-[#e6e6e6]/50 text-[#0d0d0d]'
                  : 'bg-sidebar-accent text-sidebar-foreground/90',
              )}
            >
              {route.badge}
            </span>
          )}
        </>
      )}
    </>
  )

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={(triggerProps) => (
            <NavLink
              {...triggerProps}
              to={route.path}
              end={route.path === '/'}
              onClick={onNavigate}
              aria-label={route.label}
              className={cn(linkClassName, triggerProps.className)}
            >
              {linkContent}
            </NavLink>
          )}
        />
        <TooltipContent side="right" sideOffset={8}>
          <span>{route.label}</span>
          {route.badge && (
            <span className="ml-1 rounded bg-white/60 px-1.5 py-0.5 text-[10px]">
              {route.badge}
            </span>
          )}
        </TooltipContent>
      </Tooltip>
    )
  }

  return (
    <NavLink
      to={route.path}
      end={route.path === '/'}
      onClick={onNavigate}
      className={linkClassName}
    >
      {linkContent}
    </NavLink>
  )
}

function SidebarNavContent({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean
  onNavigate?: () => void
}) {
  return (
    <div className="flex flex-1 flex-col overflow-y-auto px-3 py-4">
      <nav aria-label="Primary navigation" className="flex flex-1 flex-col gap-5">
        {GROUP_ORDER.map((group) => {
          const routes = APP_ROUTES.filter((route) => route.group === group)
          return (
            <div key={group} className="flex flex-col gap-1">
              {!collapsed ? (
                <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wider text-sidebar-foreground/50 uppercase">
                  {NAVIGATION_GROUP_LABELS[group]}
                </p>
              ) : (
                <Separator className="mx-auto my-1 w-6 bg-sidebar-border" />
              )}

              {routes.map((route) => (
                <SidebarNavItem
                  key={route.id}
                  route={route}
                  collapsed={collapsed}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          )
        })}
      </nav>

      <div className="mt-6 border-t border-sidebar-border pt-4">
        <div
          className={cn(
            'flex items-center gap-3 rounded-lg bg-sidebar-accent/70 px-3 py-2.5',
            collapsed && 'justify-center px-2',
          )}
        >
          <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-[#2b2b2b]/[0.08] text-[#2b2b2b]">
            <Building2 className="size-4" aria-hidden="true" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[#0d0d0d]">
                Your workspace
              </p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-primary" />
                <span className="truncate text-[11px] text-sidebar-foreground/70">
                  Frontend preview
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * Responsive navigation sidebar for desktop rail and mobile/tablet drawer.
 */
export function AppSidebar({
  collapsed,
  mobileOpen,
  onMobileOpenChange,
}: AppSidebarProps) {
  return (
    <>
      <aside
        aria-label="Workspace sidebar"
        className={cn(
          'hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex',
          collapsed ? 'w-[72px]' : 'w-64',
        )}
      >
        <BrandLogo collapsed={collapsed} />
        <SidebarNavContent collapsed={collapsed} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-72 border-r border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>AssetLoop Navigation</SheetTitle>
            <SheetDescription>Primary workspace navigation links</SheetDescription>
          </SheetHeader>
          <BrandLogo collapsed={false} />
          <SidebarNavContent
            collapsed={false}
            onNavigate={() => onMobileOpenChange(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  )
}
