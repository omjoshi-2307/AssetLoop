import { Bell, Check, Menu, RefreshCw } from 'lucide-react'
import { useState, type FormEvent } from 'react'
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
import { fetchNotifications, markNotificationRead, type NotificationRecord } from '@/features/workspace/api'

/**
 * Editorial workspace masthead.
 * Desktop keeps primary navigation in the top bar; compact screens use a drawer.
 * Notifications are capability-scoped: users load a listing or requester stream with its access key.
 */
export function AppHeader() {
  const location = useLocation()
  const [notificationKey, setNotificationKey] = useState('')
  const [notifications, setNotifications] = useState<NotificationRecord[]>([])
  const [notificationError, setNotificationError] = useState('')
  const [notificationNotice, setNotificationNotice] = useState('')
  const [notificationLoading, setNotificationLoading] = useState(false)

  async function loadNotifications(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    if (!notificationKey.trim() || notificationLoading) return
    setNotificationLoading(true)
    setNotificationError('')
    setNotificationNotice('')
    try {
      const result = await fetchNotifications(notificationKey.trim())
      setNotifications(result)
      setNotificationNotice(`${result.filter((item) => !item.readAt).length} unread notification(s).`)
    } catch (error) {
      setNotificationError(error instanceof Error ? error.message : 'Notifications could not be loaded.')
      setNotifications([])
    } finally {
      setNotificationLoading(false)
    }
  }

  async function markRead(notificationId: string) {
    try {
      const updated = await markNotificationRead(notificationKey.trim(), notificationId)
      setNotifications((current) => current.map((item) => item.id === updated.id ? updated : item))
    } catch (error) {
      setNotificationError(error instanceof Error ? error.message : 'The notification could not be marked as read.')
    }
  }

  function clearNotificationAccess() {
    setNotificationKey('')
    setNotifications([])
    setNotificationError('')
    setNotificationNotice('Access key cleared from this page.')
  }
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
                  className="relative size-10 border-border bg-transparent text-foreground hover:bg-secondary"
                  aria-label="Open notifications"
                />
              }
            >
              <Bell className="size-[17px]" aria-hidden="true" />
              {notifications.some((item) => !item.readAt) ? <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-foreground" aria-hidden="true" /> : null}
            </PopoverTrigger>
            <PopoverContent align="end" className="w-[min(92vw,390px)] border-border bg-popover text-popover-foreground">
              <PopoverHeader>
                <PopoverTitle className="text-sm">Notifications</PopoverTitle>
                <p className="text-xs leading-5 text-muted-foreground">Load events using a listing owner key or requester history key. The key stays in this page’s memory only.</p>
              </PopoverHeader>
              <form onSubmit={loadNotifications} className="space-y-2 border-b border-border pb-3">
                <label className="block space-y-1 text-[11px] font-medium text-foreground">
                  Owner or requester access key
                  <input
                    type="password"
                    autoComplete="off"
                    value={notificationKey}
                    onChange={(event) => setNotificationKey(event.target.value)}
                    placeholder="Paste access key"
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                  />
                </label>
                <div className="flex gap-2">
                  <button type="submit" disabled={notificationLoading || !notificationKey.trim()} className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50">
                    {notificationLoading ? <RefreshCw className="size-3 animate-spin" /> : <Bell className="size-3" />}
                    {notificationLoading ? 'Loading…' : 'Load notifications'}
                  </button>
                  <button type="button" onClick={() => void loadNotifications()} disabled={notificationLoading || !notificationKey.trim()} className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold text-foreground disabled:opacity-50">
                    <RefreshCw className="size-3" /> Refresh
                  </button>
                  {notificationKey ? <button type="button" onClick={clearNotificationAccess} className="ml-auto text-[11px] text-muted-foreground underline">Clear key</button> : null}
                </div>
              </form>
              {notificationError ? <p role="alert" className="py-2 text-xs text-destructive">{notificationError}</p> : null}
              {notificationNotice ? <p role="status" className="py-2 text-[11px] text-muted-foreground">{notificationNotice}</p> : null}
              {notifications.length ? (
                <div className="max-h-80 space-y-2 overflow-y-auto py-2">
                  {notifications.map((item) => (
                    <article key={item.id} className={`rounded-lg border p-3 ${item.readAt ? 'border-border bg-background' : 'border-foreground/20 bg-secondary/40'}`}>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-xs font-semibold text-foreground">{item.title}</h3>
                        {!item.readAt ? <span className="mt-1 size-1.5 shrink-0 rounded-full bg-foreground" aria-label="Unread" /> : null}
                      </div>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">{item.message}</p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <time className="text-[10px] text-muted-foreground" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
                        {!item.readAt ? <button type="button" onClick={() => void markRead(item.id)} className="inline-flex items-center gap-1 text-[10px] font-semibold text-foreground underline"><Check className="size-3" /> Mark read</button> : <span className="text-[10px] text-muted-foreground">Read</span>}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="py-5 text-center text-xs leading-5 text-muted-foreground">{notificationKey ? 'No notifications were returned for this access key.' : 'Enter an access key to load request and booking updates.'}</p>
              )}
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
