import { useMemo, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  KeyRound,
  PackageCheck,
  Search,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Empty, Field, Notice, PageHeading, Status } from '@/components/workspace/WorkspacePrimitives'
import {
  createOwnerBooking,
  decideOwnerRequest,
  fetchOwnerRequests,
  fetchRequesterHistory,
  type OwnerRequest,
  type RequesterHistory,
} from '@/features/workspace/api'
import { useWorkspaceState } from '@/features/workspace/store'

type RequestFilter = 'All' | 'Pending' | 'Approved' | 'Declined' | 'Cancelled'

const inputClass = 'h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground'
const primaryButton = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-45'
const secondaryButton = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-45'

function dateLabel(value: string): string {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

function RequestProgress({ approved, required }: { approved: number; required: number }) {
  const percentage = required > 0 ? Math.min(100, Math.round((approved / required) * 100)) : 0
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
        <span>Requirement fulfilment</span>
        <span className="font-medium tabular-nums text-foreground">{approved} of {required} approved</span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-secondary"
        role="progressbar"
        aria-label="Requirement fulfilment"
        aria-valuemin={0}
        aria-valuemax={required}
        aria-valuenow={Math.min(approved, required)}
      >
        <div className="h-full rounded-full bg-foreground transition-[width] duration-300" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  )
}

function RequestCard({
  request,
  busy,
  onDecision,
  onCreateBooking,
}: {
  request: OwnerRequest
  busy: string
  onDecision: (requestId: string, decision: 'approve' | 'decline') => void
  onCreateBooking: (requestId: string) => void
}) {
  const canApprove = request.status === 'Pending' && request.quantity <= request.remainingQuantity
  return (
    <article className="surface-panel space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="editorial-eyebrow">Supplier request</p>
          <h3 className="mt-2 break-words text-base font-semibold tracking-tight text-foreground">
            {request.requester?.requirementTitle ?? 'Requirement request'}
          </h3>
          {request.requester?.itemLabel ? <p className="mt-1 text-xs text-muted-foreground">Item · {request.requester.itemLabel}</p> : null}
        </div>
        <Status>{request.status}</Status>
      </div>

      <div className="grid gap-3 rounded-lg bg-secondary/45 p-3 sm:grid-cols-3">
        <div><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Requested</p><p className="mt-1 text-sm font-semibold tabular-nums">{request.quantity} units</p></div>
        <div><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Dates</p><p className="mt-1 text-xs font-medium">{dateLabel(request.startDate)} – {dateLabel(request.endDate)}</p></div>
        <div><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Location</p><p className="mt-1 text-xs font-medium">{request.requester?.location ?? 'Not supplied'}</p></div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>{request.requester?.name ?? 'Requester'}</span>
        <span className="break-all">{request.requester?.email ?? 'Contact unavailable'}</span>
      </div>
      {request.message ? <p className="whitespace-pre-wrap break-words border-l-2 border-border pl-3 text-xs leading-5 text-muted-foreground">{request.message}</p> : null}
      <RequestProgress approved={request.approvedQuantity} required={request.requiredQuantity} />

      {request.status === 'Pending' ? (
        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          <button type="button" className={primaryButton} disabled={!!busy || !canApprove} onClick={() => onDecision(request.id, 'approve')}>
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
            {busy === request.id ? 'Saving decision…' : 'Approve request'}
          </button>
          <button type="button" className={secondaryButton} disabled={!!busy} onClick={() => onDecision(request.id, 'decline')}>
            <XCircle className="size-3.5" aria-hidden="true" /> Decline
          </button>
          {!canApprove ? <p className="w-full text-[11px] text-muted-foreground">The remaining requirement quantity is lower than this request. Review the latest fulfilment before approving.</p> : null}
        </div>
      ) : null}

      {request.status === 'Approved' && request.bookingEligible && !request.bookingId ? (
        <div className="border-t border-border pt-3">
          <button type="button" className={primaryButton} disabled={!!busy} onClick={() => onCreateBooking(request.id)}>
            <PackageCheck className="size-3.5" aria-hidden="true" />
            {busy === request.id ? 'Creating booking…' : 'Create rental booking'}
          </button>
          <p className="mt-2 text-[11px] text-muted-foreground">The server re-checks inventory and dates when the booking is created.</p>
        </div>
      ) : null}
      {request.bookingId ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
          <span className="font-medium text-foreground">Booking created</span>
          <Link className="inline-flex items-center gap-1 font-semibold underline underline-offset-4" to="/app/bookings">Manage booking <ArrowRight className="size-3" /></Link>
        </div>
      ) : null}
      {request.status === 'Approved' && !request.bookingEligible ? (
        <p className="border-t border-border pt-3 text-xs text-muted-foreground">This approved {request.bookingEligible ? 'rental' : 'non-rental'} request does not create a rental booking.</p>
      ) : null}
    </article>
  )
}

export function RequestsPage() {
  const state = useWorkspaceState()
  const [ownerKey, setOwnerKey] = useState('')
  const [requesterKey, setRequesterKey] = useState('')
  const [requesterHistory, setRequesterHistory] = useState<RequesterHistory[]>([])
  const [ownerRequests, setOwnerRequests] = useState<OwnerRequest[]>([])
  const [ownerLoaded, setOwnerLoaded] = useState(false)
  const [requesterLoaded, setRequesterLoaded] = useState(false)
  const [ownerNotice, setOwnerNotice] = useState('')
  const [requesterNotice, setRequesterNotice] = useState('')
  const [loadingOwner, setLoadingOwner] = useState(false)
  const [loadingRequester, setLoadingRequester] = useState(false)
  const [busyId, setBusyId] = useState('')
  const [filter, setFilter] = useState<RequestFilter>('All')
  const [search, setSearch] = useState('')

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase()
    return ownerRequests.filter((request) => {
      const matchesFilter = filter === 'All' || request.status === filter
      const searchable = [
        request.requester?.requirementTitle,
        request.requester?.itemLabel,
        request.requester?.name,
        request.requester?.email,
        request.requester?.location,
        request.message,
      ].filter(Boolean).join(' ').toLowerCase()
      return matchesFilter && (!query || searchable.includes(query))
    })
  }, [filter, ownerRequests, search])

  async function loadOwnerInbox(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const key = ownerKey.trim()
    if (!key || loadingOwner) return
    setLoadingOwner(true)
    setOwnerNotice('')
    setOwnerLoaded(false)
    setOwnerRequests([])
    try {
      setOwnerRequests(await fetchOwnerRequests(key))
      setOwnerLoaded(true)
      setOwnerNotice('Owner inbox loaded. This access key remains in this page’s memory only.')
    } catch (error) {
      setOwnerNotice(error instanceof Error ? error.message : 'The owner inbox could not be loaded.')
    } finally {
      setLoadingOwner(false)
    }
  }

  async function loadRequesterHistory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const key = requesterKey.trim()
    if (!key || loadingRequester) return
    setLoadingRequester(true)
    setRequesterNotice('')
    setRequesterLoaded(false)
    setRequesterHistory([])
    try {
      setRequesterHistory(await fetchRequesterHistory(key))
      setRequesterLoaded(true)
      setRequesterNotice('Requester history loaded from the shared database.')
    } catch (error) {
      setRequesterNotice(error instanceof Error ? error.message : 'Requester history could not be loaded.')
    } finally {
      setLoadingRequester(false)
    }
  }

  async function decide(requestId: string, decision: 'approve' | 'decline') {
    if (!ownerKey.trim() || busyId) return
    setBusyId(requestId)
    setOwnerNotice('')
    try {
      const updated = await decideOwnerRequest(ownerKey.trim(), requestId, decision)
      setOwnerRequests((current) => current.map((item) => item.id === requestId ? { ...item, status: updated.status } : item))
      try {
        setOwnerRequests(await fetchOwnerRequests(ownerKey.trim()))
        setOwnerNotice(`Request ${decision === 'approve' ? 'approved' : 'declined'} successfully.`)
      } catch {
        setOwnerNotice('The decision was saved, but the inbox could not refresh. Reopen the inbox to load the latest fulfilment totals.')
      }
    } catch (error) {
      setOwnerNotice(error instanceof Error ? error.message : 'The decision could not be saved.')
    } finally {
      setBusyId('')
    }
  }

  async function createBooking(requestId: string) {
    if (!ownerKey.trim() || busyId) return
    setBusyId(requestId)
    setOwnerNotice('')
    try {
      const booking = await createOwnerBooking(ownerKey.trim(), requestId)
      setOwnerRequests((current) => current.map((item) => item.id === requestId ? { ...item, bookingId: booking.id } : item))
      try {
        setOwnerRequests(await fetchOwnerRequests(ownerKey.trim()))
        setOwnerNotice('Rental booking created. It is now available in the Bookings workspace.')
      } catch {
        setOwnerNotice('The booking was created, but the inbox could not refresh. Reopen the inbox to load the latest details.')
      }
    } catch (error) {
      setOwnerNotice(error instanceof Error ? error.message : 'The booking could not be created.')
    } finally {
      setBusyId('')
    }
  }

  const pendingCount = ownerRequests.filter((request) => request.status === 'Pending').length
  const approvedCount = ownerRequests.filter((request) => request.status === 'Approved').length
  const declinedCount = ownerRequests.filter((request) => request.status === 'Declined').length

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="AssetLoop / Operations"
        title="Requests"
        description="Review supplier enquiries, make controlled decisions and follow fulfilment progress across your listings."
        action={<Link to="/app/smartmatch" className={secondaryButton}>Create requirement <Sparkles className="size-3.5" aria-hidden="true" /></Link>}
      />

      <section className="surface-panel space-y-5 p-5 sm:p-6" aria-labelledby="owner-inbox-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl">
            <p className="editorial-eyebrow">01 / Supplier operations</p>
            <h2 id="owner-inbox-heading" className="mt-2 text-lg font-semibold tracking-tight">Owner inbox</h2>
            <p className="mt-2 text-xs leading-6 text-muted-foreground">Use the owner access key generated when you published a listing. Each key is scoped to its listing; no account login is required.</p>
          </div>
          <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-foreground"><KeyRound className="size-4" aria-hidden="true" /></span>
        </div>
        <form onSubmit={loadOwnerInbox} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <label className="sr-only" htmlFor="owner-access-key">Owner access key</label>
          <input id="owner-access-key" className={inputClass} type="password" autoComplete="off" spellCheck={false} disabled={loadingOwner || !!busyId} value={ownerKey} onChange={(event) => { setOwnerKey(event.target.value); setOwnerRequests([]); setOwnerLoaded(false); setOwnerNotice('') }} placeholder="Paste owner access key" />
          <button className={primaryButton} disabled={loadingOwner || !ownerKey.trim()}>{loadingOwner ? 'Loading inbox…' : 'Open owner inbox'} <ArrowRight className="size-3.5" aria-hidden="true" /></button>
        </form>
        <div className="flex items-start gap-2 rounded-lg border border-border bg-secondary/35 p-3 text-[11px] leading-5 text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>Keep this key private. Anyone who has it can view and manage requests for the associated listing. AssetLoop does not store it in browser storage.</p>
        </div>
        {ownerNotice ? <p role="status" aria-live="polite" className="text-xs text-foreground">{ownerNotice}</p> : null}

        {ownerLoaded ? (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { label: 'Pending review', value: pendingCount, icon: Clock3 },
                { label: 'Approved', value: approvedCount, icon: CheckCircle2 },
                { label: 'Declined', value: declinedCount, icon: XCircle },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-border bg-background p-4">
                  <item.icon className="size-4 text-muted-foreground" aria-hidden="true" />
                  <p className="mt-3 text-2xl font-semibold tabular-nums">{item.value}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{item.label}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="w-full sm:max-w-xs">
                <Field label="Find a request">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <input className={inputClass + ' pl-9'} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, requester or location" />
                  </div>
                </Field>
              </div>
              <label className="flex flex-col gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Status
                <select className={inputClass + ' sm:w-44'} value={filter} onChange={(event) => setFilter(event.target.value as RequestFilter)}>
                  <option>All</option><option>Pending</option><option>Approved</option><option>Declined</option><option>Cancelled</option>
                </select>
              </label>
            </div>
            {filteredRequests.length ? (
              <div className="grid gap-3">
                {filteredRequests.map((request) => (
                  <RequestCard key={request.id} request={request} busy={busyId} onDecision={decide} onCreateBooking={createBooking} />
                ))}
              </div>
            ) : (
              <Empty
                title={ownerRequests.length ? 'No requests match this view' : 'No requests for this listing yet'}
                detail={ownerRequests.length ? 'Change the status filter or search phrase to see other requests.' : 'New requests submitted against this listing will appear here after they are created.'}
              />
            )}
          </>
        ) : null}
      </section>

      <section className="surface-panel space-y-5 p-5 sm:p-6" aria-labelledby="requester-history-heading">
        <div>
          <p className="editorial-eyebrow">02 / Request tracking</p>
          <h2 id="requester-history-heading" className="mt-2 text-lg font-semibold tracking-tight">Requester history</h2>
          <p className="mt-2 max-w-2xl text-xs leading-6 text-muted-foreground">Retrieve requirements, supplier responses, approval progress and booking references from any device with the requester access key shown after requirement creation.</p>
        </div>
        <form onSubmit={loadRequesterHistory} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <label className="sr-only" htmlFor="requester-access-key">Requester access key</label>
          <input id="requester-access-key" className={inputClass} type="password" autoComplete="off" spellCheck={false} disabled={loadingRequester} value={requesterKey} onChange={(event) => { setRequesterKey(event.target.value); setRequesterHistory([]); setRequesterLoaded(false); setRequesterNotice('') }} placeholder="Paste requester access key" />
          <button className={secondaryButton} disabled={loadingRequester || !requesterKey.trim()}>{loadingRequester ? 'Loading history…' : 'Load my history'} <ArrowRight className="size-3.5" aria-hidden="true" /></button>
        </form>
        {requesterNotice ? <p role="status" aria-live="polite" className="text-xs text-foreground">{requesterNotice}</p> : null}
        {requesterLoaded ? requesterHistory.length ? (
          <div className="grid gap-3">
            {requesterHistory.map((entry) => (
              <article key={entry.id} className="rounded-lg border border-border bg-background p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><h3 className="text-sm font-semibold">{entry.title}</h3><p className="mt-1 text-xs text-muted-foreground">{entry.location} · {dateLabel(entry.startDate)} – {dateLabel(entry.endDate)}</p></div>
                  <Status>{`${entry.items.length} item(s)`}</Status>
                </div>
                <div className="mt-4 space-y-4">
                  {entry.items.map((item) => (
                    <div key={item.id} className="space-y-3 border-t border-border pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div><p className="text-xs font-semibold">{item.label}</p><p className="mt-1 text-[11px] text-muted-foreground">{item.approvedQuantity} approved · {item.remainingQuantity} remaining of {item.requiredQuantity}</p></div>
                        <Status>{item.remainingQuantity === 0 ? 'Fulfilled' : item.approvedQuantity > 0 ? 'Partially fulfilled' : 'Awaiting approval'}</Status>
                      </div>
                      {item.requests.length ? item.requests.map((request) => (
                        <div key={request.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-secondary/45 px-3 py-2 text-xs">
                          <div className="min-w-0"><p className="font-medium">{request.asset?.title ?? 'Supplier listing'}</p><p className="mt-1 text-[11px] text-muted-foreground">{request.quantity} unit(s) · {dateLabel(request.startDate)} – {dateLabel(request.endDate)}</p></div>
                          <div className="flex items-center gap-2"><Status>{request.status}</Status>{request.bookingId ? <span className="text-[10px] font-medium text-muted-foreground">Booking created</span> : null}</div>
                        </div>
                      )) : <p className="text-xs text-muted-foreground">No supplier requests have been sent for this item yet.</p>}
                    </div>
                  ))}
                  {entry.legacy?.requests.map((request) => (
                    <div key={request.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                      <span>{request.asset?.title ?? 'Supplier listing'} · {request.quantity} unit(s)</span><Status>{request.status}</Status>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        ) : <Empty title="No saved requirements found" detail="This access key is valid, but no requirement history was returned." /> : null}
      </section>

      <section className="space-y-4" aria-labelledby="local-requests-heading">
        <div><p className="editorial-eyebrow">03 / This browser</p><h2 id="local-requests-heading" className="mt-2 text-lg font-semibold">Recently submitted requests</h2><p className="mt-1 text-xs text-muted-foreground">A convenience cache only. Use requester history above for the shared, cross-device record.</p></div>
        {state.requests.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {state.requests.map((request) => {
              const asset = state.assets.find((item) => item.id === request.assetId)
              const requirement = state.requirements.find((item) => item.id === request.requirementId)
              const item = requirement?.items?.find((candidate) => candidate.id === request.requirementItemId)
              return (
                <article key={request.id} className="surface-panel space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2"><h3 className="text-sm font-semibold">{asset?.title ?? 'Asset listing'}</h3><Status>{request.status}</Status></div>
                  <p className="text-xs text-muted-foreground">{requirement?.title ?? 'Saved requirement'}{item ? ` · ${item.label}` : ''}</p>
                  <p className="text-xs text-muted-foreground">{request.quantity} unit(s) · {dateLabel(request.startDate)} – {dateLabel(request.endDate)}</p>
                </article>
              )
            })}
          </div>
        ) : <Empty title="No locally cached requests" detail="Requests submitted in this browser will appear here. The requester history above is the cross-device source of truth." />}
      </section>
    </div>
  )
}
