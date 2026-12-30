import { Bell, Menu } from 'lucide-react'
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
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { APP_ROUTES } from '@/config/navigation'
import { cn } from '@/lib/utils'

/**
 * Editorial workspace masthead.
 * Desktop keeps primary navigation in the top bar; compact screens use a drawer.
 * Notification UI remains an honest placeholder until a real notification service exists.
 */
export function AppHeader() {
  const location = useLocation()
  const activeRoute = APP_ROUTES.find((route) =>
    route.path === '/app'
      ? location.pathname === '/app'
      : location.pathname.startsWith(route.path),
  )

  return (
    <header className="sticky top-0 z-40 border-b border-border/90 bg-background/95 backdrop-blur-xl supports-[backdrop-filter]:bg-background/85">
      <div className="mx-auto flex min-h-[72px] w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Sheet>
            <SheetTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-10 shrink-0 border-border bg-transparent text-foreground hover:bg-secondary lg:hidden"
                  aria-label="Open workspace navigation"
                />
              }
            >
              <Menu className="size-[18px]" aria-hidden="true" />
            </SheetTrigger>
            <SheetContent side="left" className="w-[min(88vw,360px)] border-r border-border bg-background p-0 text-foreground">
              <SheetHeader className="border-b border-border px-6 py-6 text-left">
                <SheetTitle><AssetLoopBrand /></SheetTitle>
                <SheetDescription className="text-muted-foreground">
                  Workspace navigation
                </SheetDescription>
              </SheetHeader>
              <nav aria-label="Mobile workspace navigation" className="flex flex-col gap-1 p-4">
                {APP_ROUTES.map((route) => {
                  const Icon = route.icon
                  return (
                    <SheetClose
                      key={route.id}
                      render={
                        <NavLink
                          to={route.path}
                          end={route.path === '/app'}
                          className={({ isActive }) => cn(
                            'group flex min-h-12 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                            isActive
                              ? 'bg-primary text-primary-foreground'
                              : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                          )}
                        />
                      }
                    >
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      {route.label}
                    </SheetClose>
                  )
                })}
              </nav>
              <div className="mt-auto border-t border-border px-6 py-5">
                <p className="editorial-eyebrow">AssetLoop workspace</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Put existing resources to better use.
                </p>
              </div>
            </SheetContent>
          </Sheet>

          <Link to="/app" aria-label="AssetLoop workspace home" className="shrink-0">
            <AssetLoopBrand />
          </Link>

          <span className="hidden h-8 w-px bg-border md:block" />
          <div className="hidden min-w-0 md:block lg:hidden">
            <p className="editorial-eyebrow">Workspace</p>
            <p className="truncate text-sm font-medium text-foreground">
              {activeRoute?.label ?? 'Overview'}
            </p>
          </div>
        </div>

        <nav aria-label="Primary workspace navigation" className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 lg:flex">
          {APP_ROUTES.map((route) => {
            const Icon = route.icon
            return (
              <NavLink
                key={route.id}
                to={route.path}
                end={route.path === '/app'}
                className={({ isActive }) => cn(
                  'group relative inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition-colors 2xl:px-3.5',
                  isActive
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground',
                )}
              >
                <Icon className="size-4 shrink-0 opacity-75 transition-transform duration-200 group-hover:scale-105" aria-hidden="true" />
                {route.label}
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute inset-x-3 -bottom-[17px] h-[2px] origin-center rounded-full bg-foreground transition-transform duration-300',
                    location.pathname === route.path || (route.path !== '/app' && location.pathname.startsWith(route.path))
                      ? 'scale-x-100'
                      : 'scale-x-0',
                  )}
                />
              </NavLink>
            )
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Popover>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-10 border-border bg-transparent text-foreground hover:bg-secondary"
                  aria-label="Open notifications"
                />
              }
            >
              <Bell className="size-[17px]" aria-hidden="true" />
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 border-border bg-popover text-popover-foreground">
              <PopoverHeader>
                <PopoverTitle className="text-sm">Notifications</PopoverTitle>
                <p className="text-xs text-muted-foreground">Not connected yet</p>
              </PopoverHeader>
              <div className="py-6 text-center text-sm leading-relaxed text-muted-foreground">
                Notifications will appear here when a notification service is connected.
              </div>
            </PopoverContent>
          </Popover>
          <Link
            to="/app/assets"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span>List an asset</span>
          </Link>
        </div>
      </div>
    </header>
  )
}
