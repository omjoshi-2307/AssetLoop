import { useMemo, useState, type FormEvent } from 'react'
import { Activity, ArrowRight, CalendarDays, CheckCircle2, Clock3, KeyRound, PackageCheck, ShieldCheck, XCircle } from 'lucide-react'
import { Empty, PageHeading, Status } from '@/components/workspace/WorkspacePrimitives'
import { fetchOwnerBookings, updateOwnerBooking, type OwnerBooking } from '@/features/workspace/api'
import type { BookingStatus } from '@/features/workspace/domain'

type BookingFilter = 'All' | BookingStatus

const inputClass = 'h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground'
const primaryButton = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-45'
const secondaryButton = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-45'

function localDateKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function dateLabel(value: string): string {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

function BookingCard({
  booking,
  busy,
  today,
  onChangeStatus,
}: {
  booking: OwnerBooking
  busy: boolean
  today: string
  onChangeStatus: (id: string, status: 'active' | 'completed' | 'cancelled') => void
}) {
  const canActivate = booking.status === 'Upcoming' && today >= booking.startDate && today <= booking.endDate
  const canComplete = (booking.status === 'Upcoming' || booking.status === 'Active') && today > booking.endDate
  const canCancel = booking.status === 'Upcoming' && today < booking.startDate

  return (
    <article className="surface-panel space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="editorial-eyebrow">Rental booking</p>
          <h3 className="mt-2 break-words text-base font-semibold tracking-tight">{booking.requester?.requirementTitle ?? 'Rental booking'}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{booking.requester?.name ?? 'Requester'} · {booking.requester?.email ?? 'Contact unavailable'}</p>
        </div>
        <Status>{booking.status}</Status>
      </div>
      <div className="grid gap-3 rounded-lg bg-secondary/45 p-3 sm:grid-cols-3">
        <div><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Reserved units</p><p className="mt-1 text-sm font-semibold tabular-nums">{booking.quantity}</p></div>
        <div><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Start date</p><p className="mt-1 text-xs font-medium">{dateLabel(booking.startDate)}</p></div>
        <div><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">End date</p><p className="mt-1 text-xs font-medium">{dateLabel(booking.endDate)}</p></div>
      </div>
      <p className="text-xs text-muted-foreground">Location · {booking.requester?.location ?? 'Not supplied'}</p>
      {(canActivate || canComplete || canCancel) ? (
        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          {canActivate ? <button type="button" className={primaryButton} disabled={busy} onClick={() => onChangeStatus(booking.id, 'active')}><Activity className="size-3.5" /> Mark active</button> : null}
          {canComplete ? <button type="button" className={primaryButton} disabled={busy} onClick={() => onChangeStatus(booking.id, 'completed')}><CheckCircle2 className="size-3.5" /> Mark completed</button> : null}
          {canCancel ? <button type="button" className={secondaryButton} disabled={busy} onClick={() => onChangeStatus(booking.id, 'cancelled')}><XCircle className="size-3.5" /> Cancel booking</button> : null}
          {busy ? <span className="self-center text-xs text-muted-foreground" role="status">Updating booking…</span> : null}
        </div>
      ) : (
        <p className="border-t border-border pt-3 text-[11px] leading-5 text-muted-foreground">
          {booking.status === 'Cancelled' ? 'This booking was cancelled and no longer reserves inventory.' :
            booking.status === 'Completed' ? 'This booking is complete and no longer reserves inventory.' :
              today < booking.startDate ? 'This booking is scheduled. It can be cancelled before its start date.' :
                today <= booking.endDate ? 'This booking is within its scheduled date range.' :
                  'No further lifecycle action is available.'}
        </p>
      )}
    </article>
  )
}

export function BookingsPage() {
  const [ownerKey, setOwnerKey] = useState('')
  const [bookings, setBookings] = useState<OwnerBooking[]>([])
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [busyId, setBusyId] = useState('')
  const [filter, setFilter] = useState<BookingFilter>('All')
  const today = localDateKey()

  const visibleBookings = useMemo(() => bookings.filter((booking) => filter === 'All' || booking.status === filter), [bookings, filter])
  const counts = {
    upcoming: bookings.filter((booking) => booking.status === 'Upcoming').length,
    active: bookings.filter((booking) => booking.status === 'Active').length,
    completed: bookings.filter((booking) => booking.status === 'Completed').length,
    cancelled: bookings.filter((booking) => booking.status === 'Cancelled').length,
  }
  const reservedUnits = bookings.filter((booking) => booking.status === 'Upcoming' || booking.status === 'Active').reduce((sum, booking) => sum + booking.quantity, 0)

  async function loadBookings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const key = ownerKey.trim()
    if (!key || loading) return
    setLoading(true)
    setNotice('')
    setLoaded(false)
    setBookings([])
    try {
      setBookings(await fetchOwnerBookings(key))
      setLoaded(true)
      setNotice('Bookings loaded from the shared database.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Bookings could not be loaded.')
    } finally {
      setLoading(false)
    }
  }

  async function changeStatus(bookingId: string, status: 'active' | 'completed' | 'cancelled') {
    if (!ownerKey.trim() || busyId) return
    setBusyId(bookingId)
    setNotice('')
    try {
      const updated = await updateOwnerBooking(ownerKey.trim(), bookingId, status)
      setBookings((current) => current.map((item) => item.id === bookingId ? updated : item))
      setNotice(`Booking marked ${status} successfully.`)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The booking status could not be updated.')
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="AssetLoop / Operations"
        title="Bookings"
        description="Manage confirmed rental reservations from approval through handover and completion."
      />

      <section className="surface-panel space-y-5 p-5 sm:p-6" aria-labelledby="booking-access-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl">
            <p className="editorial-eyebrow">01 / Owner access</p>
            <h2 id="booking-access-heading" className="mt-2 text-lg font-semibold tracking-tight">Open booking operations</h2>
            <p className="mt-2 text-xs leading-6 text-muted-foreground">Use the same owner access key associated with the rental listing. The key is kept in page memory and is never saved to browser storage.</p>
          </div>
          <span className="flex size-10 items-center justify-center rounded-lg bg-secondary"><KeyRound className="size-4" aria-hidden="true" /></span>
        </div>
        <form onSubmit={loadBookings} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <label className="sr-only" htmlFor="booking-owner-key">Owner access key</label>
          <input id="booking-owner-key" className={inputClass} type="password" autoComplete="off" spellCheck={false} disabled={loading || !!busyId} value={ownerKey} onChange={(event) => { setOwnerKey(event.target.value); setBookings([]); setLoaded(false); setNotice('') }} placeholder="Paste owner access key" />
          <button className={primaryButton} disabled={loading || !ownerKey.trim()}>{loading ? 'Loading bookings…' : 'Load bookings'} <ArrowRight className="size-3.5" aria-hidden="true" /></button>
        </form>
        <div className="flex items-start gap-2 rounded-lg border border-border bg-secondary/35 p-3 text-[11px] leading-5 text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>Access is limited to bookings for the listing associated with this key. Anyone with the key can view and manage those bookings.</p>
        </div>
        {notice ? <p role="status" aria-live="polite" className="text-xs text-foreground">{notice}</p> : null}
      </section>

      {loaded ? (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Booking summary">
            {[
              { label: 'Upcoming', value: counts.upcoming, icon: CalendarDays },
              { label: 'Active', value: counts.active, icon: Activity },
              { label: 'Completed', value: counts.completed, icon: CheckCircle2 },
              { label: 'Cancelled', value: counts.cancelled, icon: XCircle },
            ].map((item) => (
              <div key={item.label} className="surface-panel p-4">
                <item.icon className="size-4 text-muted-foreground" aria-hidden="true" />
                <p className="mt-3 text-2xl font-semibold tabular-nums">{item.value}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{item.label}</p>
              </div>
            ))}
          </section>
          <section className="space-y-4" aria-labelledby="booking-list-heading">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><p className="editorial-eyebrow">02 / Reservation ledger</p><h2 id="booking-list-heading" className="mt-2 text-lg font-semibold">Rental bookings</h2><p className="mt-1 text-xs text-muted-foreground">{bookings.length} booking(s) · {reservedUnits} unit(s) currently reserved</p></div>
              <label className="flex flex-col gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Status
                <select className={inputClass + ' sm:w-44'} value={filter} onChange={(event) => setFilter(event.target.value as BookingFilter)}>
                  <option>All</option><option>Upcoming</option><option>Active</option><option>Completed</option><option>Cancelled</option>
                </select>
              </label>
            </div>
            {visibleBookings.length ? <div className="grid gap-3 lg:grid-cols-2">{visibleBookings.map((booking) => <BookingCard key={booking.id} booking={booking} busy={busyId === booking.id} today={today} onChangeStatus={changeStatus} />)}</div> :
              <Empty title={bookings.length ? 'No bookings match this filter' : 'No bookings for this listing'} detail={bookings.length ? 'Choose another status to review the remaining bookings.' : 'Approved rental requests can be converted into bookings from the Requests workspace.'} />}
          </section>
        </>
      ) : (
        <Empty title="Open a listing’s booking ledger" detail="Enter the owner access key above to retrieve confirmed rental bookings and their available lifecycle actions." />
      )}

      <div className="flex items-start gap-3 rounded-lg border border-border bg-secondary/35 p-4 text-xs leading-6 text-muted-foreground">
        <PackageCheck className="mt-1 size-4 shrink-0" aria-hidden="true" />
        <p>Inventory is checked atomically by the server when a booking is created. Status changes are also validated by the database against booking dates. This workspace does not process payments, refunds or delivery logistics.</p>
      </div>
    </div>
  )
}
