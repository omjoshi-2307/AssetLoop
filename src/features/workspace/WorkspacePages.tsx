import { useState, type FormEvent } from 'react'
import { Activity, CalendarDays, Clock3, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Requirement } from './domain'
import { updateWorkspaceState, useWorkspaceState } from './store'
import { Empty, Field, LocalDataNote, Notice, PageHeading, Status } from '@/components/workspace/WorkspacePrimitives'
import { fetchSharedAssets, fetchOwnerRequests, decideOwnerRequest, createOwnerBooking, fetchOwnerBookings, updateOwnerBooking, fetchRequesterHistory, type OwnerRequest, type OwnerBooking, type RequesterHistory } from './api'

const fieldClass = 'h-10 w-full min-w-0 border border-[#2b2b2b]/25 bg-white px-3 text-xs text-[#0d0d0d] outline-none placeholder:text-[#2b2b2b]/55 focus:border-[#0d0d0d]'
const buttonClass = 'inline-flex h-10 items-center justify-center gap-2 bg-[#0d0d0d] px-4 text-xs font-semibold text-[#e6e6e6] transition-colors hover:bg-[#2b2b2b] disabled:cursor-not-allowed disabled:opacity-40'
const quietButtonClass = 'inline-flex h-9 items-center justify-center gap-2 border border-[#2b2b2b]/25 px-3 text-xs font-semibold text-[#0d0d0d] hover:bg-[#2b2b2b]/[0.06] disabled:opacity-40'

function today() {
  return new Date().toISOString().slice(0, 10)
}

export function RequestsPage() {
  const state = useWorkspaceState()
  const [ownerKey, setOwnerKey] = useState('')
  const [requesterKey, setRequesterKey] = useState('')
  const [requesterHistory, setRequesterHistory] = useState<RequesterHistory[]>([])
  const [requesterNotice, setRequesterNotice] = useState('')
  const [loadingRequesterHistory, setLoadingRequesterHistory] = useState(false)
  const [ownerRequests, setOwnerRequests] = useState<OwnerRequest[]>([])
  const [ownerNotice, setOwnerNotice] = useState('')
  const [loadingOwnerInbox, setLoadingOwnerInbox] = useState(false)
  const [decisionBusy, setDecisionBusy] = useState('')
  const [bookingBusy, setBookingBusy] = useState('')
  async function loadRequesterHistory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!requesterKey.trim() || loadingRequesterHistory) return
    setLoadingRequesterHistory(true)
    setRequesterNotice('')
    try {
      setRequesterHistory(await fetchRequesterHistory(requesterKey.trim()))
      setRequesterNotice('Requester history loaded from the shared database.')
    } catch (error) {
      setRequesterHistory([])
      setRequesterNotice(error instanceof Error ? error.message : 'Requester history could not be loaded.')
    } finally { setLoadingRequesterHistory(false) }
  }
  async function loadOwnerInbox(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ownerKey.trim() || loadingOwnerInbox) return
    setLoadingOwnerInbox(true)
    setOwnerNotice('')
    try {
      setOwnerRequests(await fetchOwnerRequests(ownerKey.trim()))
      setOwnerNotice('Owner inbox loaded. Keep this key private.')
    } catch (error) {
      setOwnerRequests([])
      setOwnerNotice(error instanceof Error ? error.message : 'The owner inbox could not be loaded.')
    } finally { setLoadingOwnerInbox(false) }
  }
  async function decide(requestId: string, decision: 'approve' | 'decline') {
    if (!ownerKey || decisionBusy) return
    setDecisionBusy(requestId)
    try {
      await decideOwnerRequest(ownerKey, requestId, decision)
      setOwnerRequests(await fetchOwnerRequests(ownerKey))
      setOwnerNotice(`Request ${decision === 'approve' ? 'approved' : 'declined'}.`)
    } catch (error) {
      setOwnerNotice(error instanceof Error ? error.message : 'The decision could not be saved.')
    } finally { setDecisionBusy('') }
  }
  async function createBooking(requestId: string) {
    if (!ownerKey || bookingBusy) return
    setBookingBusy(requestId)
    try {
      const booking = await createOwnerBooking(ownerKey, requestId)
      setOwnerRequests((current) => current.map((item) => item.id === requestId ? { ...item, bookingId: booking.id } : item))
      setOwnerNotice('Booking created. It is now visible in the Bookings workspace.')
    } catch (error) {
      setOwnerNotice(error instanceof Error ? error.message : 'The booking could not be created.')
    } finally { setBookingBusy('') }
  }
  return <div className="space-y-8"><PageHeading eyebrow="AssetLoop / Operations" title="Requests" description="Track submitted enquiries and manage requests for listings you own." action={<Link to="/app/smartmatch" className={quietButtonClass}>Create requirement <Sparkles className="size-3.5" /></Link>} />
    <section className="space-y-4 border border-[#2b2b2b]/20 p-5">
      <div><h2 className="text-base font-semibold text-[#0d0d0d]">Owner inbox</h2><p className="mt-1 text-xs leading-5 text-[#2b2b2b]">Enter the one-time owner access key shown when you published your listing. No account or login is required.</p></div>
      <form onSubmit={loadOwnerInbox} className="flex flex-col gap-2 sm:flex-row"><input className={fieldClass} type="password" autoComplete="off" value={ownerKey} onChange={(event) => setOwnerKey(event.target.value)} placeholder="Owner access key" aria-label="Owner access key" /><button className={buttonClass} disabled={loadingOwnerInbox || !ownerKey.trim()}>{loadingOwnerInbox ? 'Loading…' : 'Open owner inbox'}</button></form>
      {ownerNotice ? <p role="status" className="text-xs text-[#0d0d0d]">{ownerNotice}</p> : null}
      {ownerRequests.length ? <div className="divide-y divide-[#2b2b2b]/15 border-y border-[#2b2b2b]/20">{ownerRequests.map((request) => <article key={request.id} className="space-y-3 py-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-sm font-semibold text-[#0d0d0d]">{request.requester?.requirementTitle ?? 'Requirement request'}{request.requester?.itemLabel ? ` · ${request.requester.itemLabel}` : ''}</h3><p className="mt-1 text-xs text-[#2b2b2b]">{request.requester?.name ?? 'Requester'} · {request.requester?.email ?? 'Contact unavailable'} · {request.quantity} unit(s) offered</p><p className="mt-1 text-[11px] text-[#2b2b2b]">Item progress: {request.approvedQuantity} / {request.requiredQuantity} approved · {request.remainingQuantity} remaining</p></div><Status>{request.status}</Status></div><p className="text-xs text-[#2b2b2b]">{request.startDate} – {request.endDate} · {request.requester?.location ?? 'Location not supplied'}</p>{request.message ? <p className="text-xs text-[#2b2b2b]">{request.message}</p> : null}
        {request.status === 'Pending' ? <div className="flex flex-wrap gap-2"><button className={buttonClass} disabled={!!decisionBusy || request.quantity > request.remainingQuantity} onClick={() => decide(request.id, 'approve')}>{decisionBusy === request.id ? 'Saving…' : 'Approve request'}</button><button className={quietButtonClass} disabled={!!decisionBusy} onClick={() => decide(request.id, 'decline')}>Decline</button></div> : null}
        {request.status === 'Approved' && request.bookingEligible && !request.bookingId ? <button className={buttonClass} disabled={!!bookingBusy} onClick={() => createBooking(request.id)}>{bookingBusy === request.id ? 'Creating booking…' : 'Create booking'}</button> : null}
        {request.bookingId ? <p className="text-xs font-semibold text-[#0d0d0d]">Booking created · <Link className="underline" to="/app/bookings">Manage booking</Link></p> : null}
        {request.status === 'Approved' && !request.bookingEligible ? <p className="text-xs text-[#2b2b2b]">This is a {request.bookingEligible ? 'rental' : 'non-rental'} enquiry; a rental booking is not applicable.</p> : null}
      </article>)}</div> : null}
      <p className="text-[10px] leading-5 text-[#2b2b2b]">The key is held only in this page's memory and is not saved to browser storage. Only approved rental requests can become bookings.</p>
    </section>
    <section className="space-y-4 border border-[#2b2b2b]/20 p-5">
      <div><h2 className="text-base font-semibold text-[#0d0d0d]">Requester history</h2><p className="mt-1 text-xs leading-5 text-[#2b2b2b]">Enter the requester access key shown after creating a requirement. This retrieves your requirements, supplier requests, approval progress and booking references from the shared database on any device.</p></div>
      <form onSubmit={loadRequesterHistory} className="flex flex-col gap-2 sm:flex-row"><input className={fieldClass} type="password" autoComplete="off" value={requesterKey} onChange={(event) => setRequesterKey(event.target.value)} placeholder="Requester access key" aria-label="Requester access key" /><button className={buttonClass} disabled={loadingRequesterHistory || !requesterKey.trim()}>{loadingRequesterHistory ? 'Loading…' : 'Load my history'}</button></form>
      {requesterNotice ? <p role="status" className="text-xs text-[#0d0d0d]">{requesterNotice}</p> : null}
      {requesterHistory.map((entry) => <article key={entry.id} className="space-y-3 border-t border-[#2b2b2b]/15 pt-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-sm font-semibold text-[#0d0d0d]">{entry.title}</h3><p className="mt-1 text-xs text-[#2b2b2b]">{entry.location} · {entry.startDate} – {entry.endDate}</p></div><Status>{`${entry.items.length} item(s)`}</Status></div>
        {entry.items.map((item) => <div key={item.id} className="space-y-2 border-l-2 border-[#2b2b2b]/20 pl-3"><div className="flex flex-wrap justify-between gap-2"><p className="text-xs font-semibold text-[#0d0d0d]">{item.label} · {item.approvedQuantity}/{item.requiredQuantity} approved · {item.remainingQuantity} remaining</p><Status>{item.remainingQuantity === 0 ? 'Fulfilled' : item.approvedQuantity > 0 ? 'Partially fulfilled' : 'Awaiting approval'}</Status></div>{item.requests.map((request) => <div key={request.id} className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#2b2b2b]"><span>{request.asset?.title ?? 'Supplier listing'} · {request.quantity} unit(s) · {request.status}{request.bookingId ? ' · Booking created' : ''}</span><Status>{request.status}</Status></div>)}</div>)}
        {entry.legacy?.requests.map((request) => <div key={request.id} className="text-xs text-[#2b2b2b]">{request.asset?.title ?? 'Supplier listing'} · {request.quantity} unit(s) · {request.status}</div>)}
      </article>)}
    </section>
    <section className="space-y-4"><h2 className="text-base font-semibold text-[#0d0d0d]">Requests submitted from this browser</h2>
    {state.requests.length === 0 ? <Empty title="No locally cached requests" detail="Requests submitted in this browser appear here. The owner inbox above retrieves requests directly from the shared database." /> :
    <div className="divide-y divide-[#2b2b2b]/15 border-y border-[#2b2b2b]/20">{state.requests.map((request) => {
      const asset = state.assets.find((item) => item.id === request.assetId)
      const requirement = state.requirements.find((item) => item.id === request.requirementId)
      const requirementItem = requirement?.items?.find((item) => item.id === request.requirementItemId)
      return <article key={request.id} className="space-y-3 py-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-semibold text-[#0d0d0d]">{asset?.title ?? 'Asset listing'}</h2><p className="mt-1 text-xs text-[#2b2b2b]">Requirement: {requirement?.title ?? 'Saved requirement'}{requirementItem ? ` · ${requirementItem.label}` : ''} · {request.quantity} unit(s)</p></div><Status>{request.status}</Status></div><p className="text-xs text-[#2b2b2b]">{request.startDate} – {request.endDate} · {request.message || 'No additional notes'}</p></article>
    })}</div>}
    </section>
  </div>
}
export function BookingsPage() {
  const [ownerKey, setOwnerKey] = useState('')
  const [bookings, setBookings] = useState<OwnerBooking[]>([])
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [busyId, setBusyId] = useState('')
  async function loadBookings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ownerKey.trim() || loading) return
    setLoading(true)
    setNotice('')
    try {
      setBookings(await fetchOwnerBookings(ownerKey.trim()))
      setNotice('Bookings loaded from the shared database.')
    } catch (error) {
      setBookings([])
      setNotice(error instanceof Error ? error.message : 'Bookings could not be loaded.')
    } finally { setLoading(false) }
  }
  async function changeStatus(bookingId: string, status: 'active' | 'completed' | 'cancelled') {
    if (!ownerKey || busyId) return
    setBusyId(bookingId)
    try {
      const updated = await updateOwnerBooking(ownerKey, bookingId, status)
      setBookings((current) => current.map((item) => item.id === bookingId ? updated : item))
      setNotice(`Booking marked ${status}.`)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The booking status could not be updated.')
    } finally { setBusyId('') }
  }
  const today = new Date()
  const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  return <div className="space-y-8"><PageHeading eyebrow="AssetLoop / Operations" title="Bookings" description="View confirmed rental bookings and manage their lifecycle using the listing's owner access key." />
    <section className="space-y-4 border border-[#2b2b2b]/20 p-5"><div><h2 className="text-base font-semibold text-[#0d0d0d]">Owner booking access</h2><p className="mt-1 text-xs leading-5 text-[#2b2b2b]">Use the same one-time owner key that controls the listing's request inbox.</p></div>
      <form onSubmit={loadBookings} className="flex flex-col gap-2 sm:flex-row"><input className={fieldClass} type="password" autoComplete="off" value={ownerKey} onChange={(event) => setOwnerKey(event.target.value)} placeholder="Owner access key" aria-label="Owner access key" /><button className={buttonClass} disabled={loading || !ownerKey.trim()}>{loading ? 'Loading…' : 'Load bookings'}</button></form>
      {notice ? <p role="status" className="text-xs text-[#0d0d0d]">{notice}</p> : null}
    </section>
    <div className="grid gap-3 sm:grid-cols-3">{[{ label: 'Upcoming', value: bookings.filter((b) => b.status === 'Upcoming').length, icon: CalendarDays }, { label: 'Active', value: bookings.filter((b) => b.status === 'Active').length, icon: Clock3 }, { label: 'Completed', value: bookings.filter((b) => b.status === 'Completed').length, icon: Activity }].map((item) => <div key={item.label} className="border border-[#2b2b2b]/20 p-4"><item.icon className="size-4 text-[#2b2b2b]" /><p className="mt-3 text-2xl font-semibold text-[#0d0d0d]">{item.value}</p><p className="mt-1 text-xs text-[#2b2b2b]">{item.label}</p></div>)}</div>
    {bookings.length === 0 ? <Empty title="No bookings loaded" detail="Enter an owner access key above to retrieve confirmed rental bookings from the shared database." /> : <div className="divide-y divide-[#2b2b2b]/15 border-y border-[#2b2b2b]/20">{bookings.map((booking) => <article key={booking.id} className="space-y-3 py-5"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-sm font-semibold text-[#0d0d0d]">{booking.requester?.requirementTitle ?? 'Rental booking'}</h2><p className="mt-1 text-xs text-[#2b2b2b]">{booking.requester?.name ?? 'Requester'} · {booking.requester?.email ?? 'Contact unavailable'}</p></div><Status>{booking.status}</Status></div><p className="text-xs text-[#2b2b2b]">{booking.quantity} unit(s) · {booking.startDate} – {booking.endDate} · {booking.requester?.location ?? 'Location not supplied'}</p><div className="flex flex-wrap gap-2">{booking.status === 'Upcoming' && localToday >= booking.startDate && localToday <= booking.endDate ? <button className={buttonClass} disabled={!!busyId} onClick={() => changeStatus(booking.id, 'active')}>Mark active</button> : null}{(booking.status === 'Upcoming' || booking.status === 'Active') && localToday > booking.endDate ? <button className={buttonClass} disabled={!!busyId} onClick={() => changeStatus(booking.id, 'completed')}>Mark completed</button> : null}{booking.status === 'Upcoming' && localToday < booking.startDate ? <button className={quietButtonClass} disabled={!!busyId} onClick={() => changeStatus(booking.id, 'cancelled')}>Cancel booking</button> : null}{busyId === booking.id ? <span className="self-center text-xs text-[#2b2b2b]">Updating…</span> : null}</div></article>)}</div>}
    <p className="text-[10px] leading-5 text-[#2b2b2b]">Booking transitions are enforced by the database using the booking dates. Inventory is checked atomically when a booking is created; date-based marketplace availability is handled separately.</p>
  </div>
}
export function AnalyticsPage() {
  const state = useWorkspaceState()
  const activeQuantity = state.bookings.filter((booking) => booking.status !== 'Cancelled' && booking.status !== 'Completed').reduce((sum, booking) => sum + booking.quantity, 0)
  const totalQuantity = state.assets.reduce((sum, asset) => sum + asset.quantity, 0)
  const stats = [{ label: 'Listed assets', value: state.assets.length }, { label: 'Total units listed', value: totalQuantity }, { label: 'Reserved units', value: activeQuantity }, { label: 'Requests', value: state.requests.length }]
  return <div className="space-y-8"><PageHeading eyebrow="AssetLoop / Intelligence" title="Analytics" description="A summary of published marketplace inventory and this browser’s local request and booking activity. Figures are calculated from actual records, not sample metrics." /><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{stats.map((item) => <div key={item.label} className="border border-[#2b2b2b]/20 p-5"><p className="text-3xl font-semibold text-[#0d0d0d]">{item.value}</p><p className="mt-2 text-xs text-[#2b2b2b]">{item.label}</p></div>)}</div><section className="space-y-3"><h2 className="text-base font-semibold text-[#0d0d0d]">Utilization by path</h2>{(['RENT', 'SELL', 'REUSE'] as const).map((path) => <div key={path} className="flex items-center justify-between border-b border-[#2b2b2b]/15 py-3"><span className="text-xs font-semibold">{path}</span><span className="text-xs text-[#2b2b2b]">{state.assets.filter((asset) => asset.path === path).length} listings</span></div>)}</section></div>
}

export function SettingsPage() {
  const state = useWorkspaceState()
  return <div className="space-y-8"><PageHeading eyebrow="AssetLoop / Workspace" title="Settings" description="Understand which records are shared through the database and which remain in this browser." /><section className="space-y-3 border border-[#2b2b2b]/20 p-5"><h2 className="text-base font-semibold text-[#0d0d0d]">Browser workspace</h2><p className="text-xs leading-6 text-[#2b2b2b]">Published asset listings are loaded from the shared database. This browser currently caches {state.requirements.length} requirement(s), {state.requests.length} request(s) and {state.bookings.length} booking(s).</p><LocalDataNote /><button className={quietButtonClass} onClick={() => { if (window.confirm('Clear this browser’s local requirements, requests and booking details? Published database listings will remain available.')) updateWorkspaceState(() => ({ assets: [], requirements: [], requests: [], bookings: [] })) }}>Clear local workspace cache</button></section></div>
}
