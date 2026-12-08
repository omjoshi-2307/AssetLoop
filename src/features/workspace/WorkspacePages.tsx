import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  Activity, ArrowRight, CalendarDays, Check, CircleHelp, Clock3,
  MapPin, Package, Plus, Search, Sparkles, X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  ASSET_CATEGORIES, createId, getAvailableQuantity, matchRequirement,
  validateAsset, validateRequirement,
  type AssetCategory, type AssetListing, type AssetRequest, type AssetCondition,
  type Booking, type Requirement, type UtilizationPath,
} from './domain'
import { updateWorkspaceState, useWorkspaceState } from './store'

const fieldClass = 'h-10 w-full min-w-0 border border-[#2b2b2b]/25 bg-white px-3 text-xs text-[#0d0d0d] outline-none placeholder:text-[#2b2b2b]/55 focus:border-[#0d0d0d]'
const buttonClass = 'inline-flex h-10 items-center justify-center gap-2 bg-[#0d0d0d] px-4 text-xs font-semibold text-[#e6e6e6] transition-colors hover:bg-[#2b2b2b] disabled:cursor-not-allowed disabled:opacity-40'
const quietButtonClass = 'inline-flex h-9 items-center justify-center gap-2 border border-[#2b2b2b]/25 px-3 text-xs font-semibold text-[#0d0d0d] hover:bg-[#2b2b2b]/[0.06] disabled:opacity-40'

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="flex flex-col gap-5 border-b border-[#2b2b2b]/20 pb-7 sm:flex-row sm:items-end sm:justify-between"><div className="max-w-3xl"><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#2b2b2b]">{eyebrow}</p><h1 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[#0d0d0d] sm:text-4xl">{title}</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-[#2b2b2b]">{description}</p></div>{action}</div>
}
function Field({ label, children, error }: { label: string; children: ReactNode; error?: string }) {
  return <label className="flex min-w-0 flex-col gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#2b2b2b]">{label}{children}{error ? <span className="text-[11px] font-medium normal-case tracking-normal text-[#0d0d0d]" role="alert">{error}</span> : null}</label>
}
function Notice({ children }: { children: ReactNode }) {
  return <div className="flex gap-3 border border-[#2b2b2b]/20 bg-[#2b2b2b]/[0.035] p-4 text-xs leading-6 text-[#2b2b2b]"><CircleHelp className="mt-1 size-4 shrink-0" aria-hidden="true" /><div>{children}</div></div>
}
function Empty({ title, detail }: { title: string; detail: string }) {
  return <div className="flex min-h-48 flex-col items-center justify-center border-y border-dashed border-[#2b2b2b]/25 px-5 py-10 text-center"><Package className="size-6 text-[#2b2b2b]" /><h3 className="mt-4 text-base font-semibold text-[#0d0d0d]">{title}</h3><p className="mt-2 max-w-md text-xs leading-6 text-[#2b2b2b]">{detail}</p></div>
}
function Status({ children }: { children: string }) {
  return <span className="inline-flex border border-[#2b2b2b]/25 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#2b2b2b]">{children}</span>
}
function formatMoney(value: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(value)
}
function LocalDataNote() {
  return <p className="text-[10px] leading-5 text-[#2b2b2b]">Prototype data is saved in this browser only. It is not shared with other devices or businesses.</p>
}
function today() {
  return new Date().toISOString().slice(0, 10)
}

export function AssetsPage() {
  const state = useWorkspaceState()
  const [open, setOpen] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [form, setForm] = useState({
    title: '', description: '', category: 'Computing equipment' as AssetCategory,
    path: 'RENT' as UtilizationPath, quantity: '1', condition: 'Good' as AssetCondition,
    location: '', price: '', currency: 'INR', availableFrom: today(),
    availableTo: today(), contactName: '', contactEmail: '',
  })
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = { ...form, quantity: Number(form.quantity), price: Number(form.price) }
    const validation = validateAsset(input)
    setErrors(validation.errors)
    if (!validation.valid) return
    const asset: AssetListing = {
      ...input, id: createId(), availableQuantity: input.quantity,
      title: input.title.trim(), description: input.description.trim(),
      location: input.location.trim(), contactName: input.contactName.trim(),
      contactEmail: input.contactEmail.trim(), createdAt: new Date().toISOString(),
    }
    updateWorkspaceState((current) => ({ ...current, assets: [asset, ...current.assets] }))
    setMessage('Asset listing saved in this browser.')
    setOpen(false)
    setForm({ title: '', description: '', category: 'Computing equipment', path: 'RENT', quantity: '1', condition: 'Good', location: '', price: '', currency: 'INR', availableFrom: today(), availableTo: today(), contactName: '', contactEmail: '' })
  }
  return <div className="space-y-8">
    <PageHeading eyebrow="AssetLoop / Operations" title="My assets" description="Publish underused business equipment for rent, sale or reuse. Keep quantities, condition, location and availability clear." action={<button className={buttonClass} onClick={() => setOpen((value) => !value)}><Plus className="size-4" /> Add asset</button>} />
    <Notice>Listings are stored locally in this browser for this prototype. They are not yet published to a shared marketplace. <LocalDataNote /></Notice>
    {message ? <p role="status" className="text-xs font-semibold text-[#0d0d0d]">{message}</p> : null}
    {open ? <form onSubmit={submit} className="space-y-5 border border-[#2b2b2b]/25 p-5 sm:p-7">
      <div><h2 className="text-lg font-semibold text-[#0d0d0d]">Create an asset listing</h2><p className="mt-1 text-xs text-[#2b2b2b]">Describe the resource and how another business can use it.</p></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Asset name" error={errors.title}><input className={fieldClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Portable projector" /></Field>
        <Field label="Category"><select className={fieldClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as AssetCategory })}>{ASSET_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></Field>
        <Field label="Utilization path"><select className={fieldClass} value={form.path} onChange={(e) => setForm({ ...form, path: e.target.value as UtilizationPath })}><option value="RENT">RENT · Temporary access</option><option value="SELL">SELL · Permanent transfer</option><option value="REUSE">REUSE · Give resource another life</option></select></Field>
        <Field label="Condition"><select className={fieldClass} value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value as AssetCondition })}>{(['New', 'Good', 'Fair', 'Needs repair'] as const).map((condition) => <option key={condition}>{condition}</option>)}</select></Field>
        <Field label="Total quantity" error={errors.quantity}><input className={fieldClass} type="number" min="1" step="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></Field>
        <Field label={form.path === 'RENT' ? 'Rate per unit (INR)' : 'Asking price / value (INR)'} error={errors.price}><input className={fieldClass} type="number" min="0" step="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="0" /></Field>
        <Field label="Location" error={errors.location}><input className={fieldClass} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="City or service area" /></Field>
        <Field label="Available from"><input className={fieldClass} type="date" value={form.availableFrom} onChange={(e) => setForm({ ...form, availableFrom: e.target.value })} /></Field>
        <Field label="Available until" error={errors.availableTo}><input className={fieldClass} type="date" value={form.availableTo} onChange={(e) => setForm({ ...form, availableTo: e.target.value })} /></Field>
        <Field label="Contact name" error={errors.contactName}><input className={fieldClass} value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} /></Field>
        <Field label="Contact email" error={errors.contactEmail}><input className={fieldClass} type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Field label="Description" error={errors.description}><textarea className="min-h-24 w-full border border-[#2b2b2b]/25 bg-white p-3 text-xs outline-none focus:border-[#0d0d0d]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Include specifications, included accessories and handover notes." /></Field></div>
      </div>
      <div className="flex flex-wrap gap-2"><button className={buttonClass} type="submit">Save listing</button><button className={quietButtonClass} type="button" onClick={() => setOpen(false)}>Cancel</button></div>
    </form> : null}
    <section className="space-y-4"><div className="flex items-end justify-between"><div><h2 className="text-base font-semibold text-[#0d0d0d]">Your inventory</h2><p className="mt-1 text-xs text-[#2b2b2b]">{state.assets.length} listing{state.assets.length === 1 ? '' : 's'} stored locally</p></div></div>
      {state.assets.length === 0 ? <Empty title="No assets listed yet" detail="Add your first underused business resource. It will become available to SmartMatch and the marketplace in this browser." /> :
      <div className="divide-y divide-[#2b2b2b]/15 border-y border-[#2b2b2b]/20">{state.assets.map((asset) => <article key={asset.id} className="grid gap-3 py-5 sm:grid-cols-[1fr_auto]"><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold text-[#0d0d0d]">{asset.title}</h3><Status>{asset.path}</Status><Status>{asset.condition}</Status></div><p className="mt-2 text-xs leading-5 text-[#2b2b2b]">{asset.description}</p><p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#2b2b2b]"><span>{asset.category}</span><span>{asset.quantity} units</span><span><MapPin className="mr-1 inline size-3" />{asset.location}</span><span>{asset.availableFrom} – {asset.availableTo}</span></p></div><div className="flex items-start gap-3 sm:flex-col sm:items-end"><p className="text-sm font-semibold text-[#0d0d0d]">{formatMoney(asset.price, asset.currency)} <span className="text-[10px] font-normal text-[#2b2b2b]">/ unit</span></p><button className={quietButtonClass} disabled={state.requests.some((request) => request.assetId === asset.id) || state.bookings.some((booking) => booking.assetId === asset.id)} title="Listings linked to requests or bookings cannot be removed." onClick={() => updateWorkspaceState((current) => ({ ...current, assets: current.assets.filter((item) => item.id !== asset.id) }))}>Remove</button></div></article>)}</div>}
    </section>
  </div>
}

export function MarketplacePage() {
  const state = useWorkspaceState()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [path, setPath] = useState('')
  const [location, setLocation] = useState('')
  const results = useMemo(() => state.assets.filter((asset) =>
    asset.quantity > 0 && asset.availableTo >= today() &&
    (!query || `${asset.title} ${asset.description}`.toLowerCase().includes(query.toLowerCase())) &&
    (!category || asset.category === category) &&
    (!path || asset.path === path) &&
    (!location || asset.location.toLowerCase().includes(location.toLowerCase())),
  ), [state.assets, query, category, path, location])
  return <div className="space-y-8"><PageHeading eyebrow="AssetLoop / Operations" title="Marketplace" description="Discover available equipment and infrastructure. Filter by resource type, utilization path and location to find practical supply." action={<Link to="/app/smartmatch" className={buttonClass}><Sparkles className="size-4" /> Find a match</Link>} />
    <div className="grid gap-3 border border-[#2b2b2b]/20 p-4 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Search"><span className="relative"><Search className="absolute left-3 top-3 size-3.5" /><input className={fieldClass + ' pl-9'} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name or description" /></span></Field>
      <Field label="Category"><select className={fieldClass} value={category} onChange={(e) => setCategory(e.target.value)}><option value="">All categories</option>{ASSET_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></Field>
      <Field label="Utilization"><select className={fieldClass} value={path} onChange={(e) => setPath(e.target.value)}><option value="">All paths</option><option>RENT</option><option>SELL</option><option>REUSE</option></select></Field>
      <Field label="Location"><input className={fieldClass} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City or region" /></Field>
    </div>
    <div className="flex items-center justify-between"><h2 className="text-base font-semibold text-[#0d0d0d]">Available resources</h2><span className="text-xs text-[#2b2b2b]">{results.length} result{results.length === 1 ? '' : 's'}</span></div>
    {results.length === 0 ? <Empty title="No matching listings" detail="Try changing your search or filters, or add an asset from My Assets. Listings created in this browser appear here." /> :
      <div className="grid gap-4 md:grid-cols-2">{results.map((asset) => <article key={asset.id} className="flex flex-col border border-[#2b2b2b]/20 p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#2b2b2b]">{asset.category}</p><h3 className="mt-2 text-lg font-semibold text-[#0d0d0d]">{asset.title}</h3></div><Status>{asset.path}</Status></div><p className="mt-3 text-xs leading-6 text-[#2b2b2b]">{asset.description}</p><div className="mt-4 grid grid-cols-2 gap-3 border-y border-[#2b2b2b]/15 py-3 text-xs"><p><span className="block text-[10px] uppercase text-[#2b2b2b]">Quantity</span><strong className="mt-1 block">{asset.quantity} units</strong></p><p><span className="block text-[10px] uppercase text-[#2b2b2b]">Condition</span><strong className="mt-1 block">{asset.condition}</strong></p><p><span className="block text-[10px] uppercase text-[#2b2b2b]">Location</span><strong className="mt-1 block">{asset.location}</strong></p><p><span className="block text-[10px] uppercase text-[#2b2b2b]">Price / unit</span><strong className="mt-1 block">{formatMoney(asset.price, asset.currency)}</strong></p></div><p className="mt-3 text-[10px] text-[#2b2b2b]">Available {asset.availableFrom} through {asset.availableTo}</p><div className="mt-4 flex flex-wrap items-center justify-between gap-2"><a className="text-xs font-semibold underline underline-offset-4" href={`mailto:${encodeURIComponent(asset.contactEmail)}?subject=${encodeURIComponent('AssetLoop enquiry: ' + asset.title)}`}>Contact listing owner</a><Link className={quietButtonClass} to="/app/smartmatch">Create requirement <ArrowRight className="size-3" /></Link></div></article>)}</div>}
    <LocalDataNote />
  </div>
}

export function SmartMatchPage() {
  const state = useWorkspaceState()
  const [requirement, setRequirement] = useState<Requirement | null>(null)
  const [matches, setMatches] = useState<ReturnType<typeof matchRequirement>>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState({ title: '', category: 'Computing equipment' as AssetCategory, path: 'RENT' as UtilizationPath, quantity: '1', condition: 'Any' as AssetCondition | 'Any', location: '', budget: '', currency: 'INR', startDate: today(), endDate: today(), notes: '', requesterName: '', requesterEmail: '' })
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = { ...form, quantity: Number(form.quantity), budget: form.budget.trim() ? Number(form.budget) : null }
    const validation = validateRequirement(input)
    setErrors(validation.errors)
    if (!validation.valid) return
    const created: Requirement = { ...input, id: createId(), title: input.title.trim(), location: input.location.trim(), requesterName: input.requesterName.trim(), requesterEmail: input.requesterEmail.trim(), createdAt: new Date().toISOString() }
    updateWorkspaceState((current) => ({ ...current, requirements: [created, ...current.requirements] }))
    setRequirement(created)
    setMatches(matchRequirement(created, { ...state, requirements: [created, ...state.requirements] }))
    setNotice('')
  }
  function sendRequest(match: (typeof matches)[number]) {
    if (!requirement) return
    const alreadySent = state.requests.some((request) => request.requirementId === requirement.id && request.assetId === match.asset.id && request.status !== 'Cancelled')
    if (alreadySent) { setNotice('A request for this listing has already been submitted for this requirement.'); return }
    if (match.availableQuantity < requirement.quantity) { setNotice('This listing does not have enough available quantity for the full requirement.'); return }
    const request: AssetRequest = { id: createId(), assetId: match.asset.id, requirementId: requirement.id, quantity: requirement.quantity, startDate: requirement.startDate, endDate: requirement.endDate, message: requirement.notes, status: 'Pending', createdAt: new Date().toISOString() }
    updateWorkspaceState((current) => ({ ...current, requests: [request, ...current.requests] }))
    setNotice('Request sent. It is now visible in Requests on this browser.')
  }
  return <div className="space-y-8"><PageHeading eyebrow="AssetLoop / Intelligence" title="SmartMatch" description="Describe a real resource requirement. AssetLoop evaluates category, condition, quantity, location, budget and date fit, then explains each result." />
    <form onSubmit={submit} className="space-y-5 border border-[#2b2b2b]/20 p-5 sm:p-7"><div><h2 className="text-lg font-semibold text-[#0d0d0d]">Build a requirement</h2><p className="mt-1 text-xs text-[#2b2b2b]">One requirement can be matched against multiple asset listings.</p></div><div className="grid gap-4 sm:grid-cols-2">
      <Field label="Requirement title" error={errors.title}><input className={fieldClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Projector setup for workshop" /></Field>
      <Field label="Category"><select className={fieldClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as AssetCategory })}>{ASSET_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></Field>
      <Field label="Minimum condition"><select className={fieldClass} value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value as AssetCondition | 'Any' })}><option value="Any">Any condition</option><option>New</option><option>Good</option><option>Fair</option></select></Field>
      <Field label="Utilization path"><select className={fieldClass} value={form.path} onChange={(e) => setForm({ ...form, path: e.target.value as UtilizationPath })}><option>RENT</option><option>SELL</option><option>REUSE</option></select></Field>
      <Field label="Quantity required" error={errors.quantity}><input className={fieldClass} type="number" min="1" step="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></Field>
      <Field label="Location" error={errors.location}><input className={fieldClass} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="City or service area" /></Field>
      <Field label="Maximum budget (INR)" error={errors.budget}><input className={fieldClass} type="number" min="0" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} placeholder="Optional" /></Field>
      <Field label="Start date"><input className={fieldClass} type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></Field>
      <Field label="End date" error={errors.endDate}><input className={fieldClass} type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></Field>
      <Field label="Contact name" error={errors.requesterName}><input className={fieldClass} value={form.requesterName} onChange={(e) => setForm({ ...form, requesterName: e.target.value })} /></Field>
      <Field label="Contact email" error={errors.requesterEmail}><input className={fieldClass} type="email" value={form.requesterEmail} onChange={(e) => setForm({ ...form, requesterEmail: e.target.value })} /></Field>
      <div className="sm:col-span-2"><Field label="Additional specifications"><textarea className="min-h-20 w-full border border-[#2b2b2b]/25 bg-white p-3 text-xs" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Brand, model, dimensions, included accessories or other constraints." /></Field></div>
    </div><button className={buttonClass} type="submit"><Sparkles className="size-4" /> Find matching assets</button></form>
    {notice ? <p role="status" className="border border-[#2b2b2b]/20 p-3 text-xs text-[#0d0d0d]">{notice}</p> : null}
    {requirement ? <section className="space-y-4"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2b2b2b]">Matching results</p><h2 className="mt-1 text-xl font-semibold text-[#0d0d0d]">{matches.length} eligible listing{matches.length === 1 ? '' : 's'} with available stock</h2><p className="mt-1 text-xs text-[#2b2b2b]">Sorted by constraint fit. A match score is a deterministic fit indicator, not a guarantee.</p></div><button className={quietButtonClass} onClick={() => { setRequirement(null); setMatches([]); setNotice('') }}>New requirement</button></div>
      {matches.length === 0 ? <Empty title="No available matches yet" detail="No current listing has stock for the selected dates and utilization path. Try adjusting the quantity, location or dates." /> :
      <div className="space-y-3">{matches.map((match) => <article key={match.asset.id} className="border border-[#2b2b2b]/20 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-base font-semibold text-[#0d0d0d]">{match.asset.title}</h3><p className="mt-1 text-xs text-[#2b2b2b]">{match.asset.category} · {match.asset.location} · {formatMoney(match.asset.price, match.asset.currency)} / unit</p></div><div className="text-right"><p className="text-xl font-semibold text-[#0d0d0d]">{match.score}<span className="text-xs font-normal">/100</span></p><p className="text-[10px] uppercase text-[#2b2b2b]">Fit score</p></div></div><div className="mt-4 grid gap-2 sm:grid-cols-2"><div><p className="text-[10px] font-semibold uppercase text-[#2b2b2b]">Satisfied</p>{match.reasons.map((reason) => <p key={reason} className="mt-1 flex items-center gap-2 text-xs"><Check className="size-3" />{reason}</p>)}</div><div><p className="text-[10px] font-semibold uppercase text-[#2b2b2b]">Needs review</p>{match.warnings.length ? match.warnings.map((warning) => <p key={warning} className="mt-1 text-xs text-[#2b2b2b]">• {warning}</p>) : <p className="mt-1 text-xs">No fit warnings.</p>}</div></div><div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#2b2b2b]/15 pt-3"><p className="text-xs text-[#2b2b2b]">{match.availableQuantity} units available for selected dates</p><button className={buttonClass} disabled={state.requests.some((request) => request.requirementId === requirement.id && request.assetId === match.asset.id && request.status !== 'Cancelled')} onClick={() => sendRequest(match)}>{state.requests.some((request) => request.requirementId === requirement.id && request.assetId === match.asset.id && request.status !== 'Cancelled') ? 'Request submitted' : 'Send request'} <ArrowRight className="size-3.5" /></button></div></article>)}</div>}</section> : <Notice>Matching runs against the asset listings saved in this browser. No sample listings or generated results are inserted.</Notice>}
  </div>
}

export function RequestsPage() {
  const state = useWorkspaceState()
  const [decisionError, setDecisionError] = useState('')
  function decide(request: AssetRequest, status: 'Approved' | 'Declined') {
    setDecisionError('')
    const listedAsset = state.assets.find((item) => item.id === request.assetId)
    if (status === 'Approved' && request.status === 'Pending' && !listedAsset) {
      setDecisionError('This asset listing no longer exists. The request cannot be approved.')
      return
    }
    if (status === 'Approved' && request.status === 'Pending' && listedAsset?.path === 'RENT') {
      const available = getAvailableQuantity(listedAsset, state.bookings, request.startDate, request.endDate)
      if (available < request.quantity) {
        setDecisionError(`Only ${available} unit(s) remain available for these dates. This request was not approved.`)
        return
      }
    }
    if (status === 'Approved' && request.status === 'Pending' && listedAsset && listedAsset.path !== 'RENT' && listedAsset.quantity < request.quantity) {
      setDecisionError(`Only ${listedAsset.quantity} unit(s) remain in this listing. This request was not approved.`)
      return
    }
    updateWorkspaceState((current) => {
      const updated = current.requests.map((item) => item.id === request.id ? { ...item, status } : item)
      if (status !== 'Approved' || request.status !== 'Pending') return { ...current, requests: updated }
      const asset = current.assets.find((item) => item.id === request.assetId)
      if (!asset) return current
      if (asset.path !== 'RENT' && asset.quantity < request.quantity) return current
      const booking: Booking | null = asset.path === 'RENT' ? {
        id: createId(), requestId: request.id, assetId: request.assetId,
        requirementId: request.requirementId, quantity: request.quantity,
        startDate: request.startDate, endDate: request.endDate,
        status: request.startDate > today() ? 'Upcoming' : 'Active', createdAt: new Date().toISOString(),
      } : null
      const assets = asset.path === 'RENT' ? current.assets : current.assets.map((item) =>
        item.id === asset.id
          ? { ...item, quantity: item.quantity - request.quantity, availableQuantity: Math.max(0, item.availableQuantity - request.quantity) }
          : item,
      )
      return { ...current, assets, requests: updated, bookings: booking ? [booking, ...current.bookings] : current.bookings }
    })
  }
  return <div className="space-y-8"><PageHeading eyebrow="AssetLoop / Operations" title="Requests" description="Track resource enquiries from submission to decision. Approving a RENT request creates a booking with the agreed quantity and dates." action={<Link to="/app/smartmatch" className={quietButtonClass}>Create requirement <Sparkles className="size-3.5" /></Link>} />
    {decisionError ? <p role="alert" className="border border-[#2b2b2b]/25 p-3 text-xs text-[#0d0d0d]">{decisionError}</p> : null}
    {state.requests.length === 0 ? <Empty title="No requests yet" detail="Create a requirement in SmartMatch and send it to a matching listing. Requests created in this browser appear here." /> :
    <div className="divide-y divide-[#2b2b2b]/15 border-y border-[#2b2b2b]/20">{state.requests.map((request) => {
      const asset = state.assets.find((item) => item.id === request.assetId)
      const requirement = state.requirements.find((item) => item.id === request.requirementId)
      return <article key={request.id} className="space-y-3 py-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-semibold text-[#0d0d0d]">{asset?.title ?? 'Removed asset'}</h2><p className="mt-1 text-xs text-[#2b2b2b]">Requirement: {requirement?.title ?? 'Unavailable'} · {request.quantity} unit(s)</p></div><Status>{request.status}</Status></div><p className="text-xs text-[#2b2b2b]">{request.startDate} – {request.endDate} · {request.message || 'No additional notes'}</p>{request.status === 'Pending' ? <div className="flex flex-wrap gap-2"><button className={buttonClass} onClick={() => decide(request, 'Approved')}><Check className="size-3.5" /> Approve request</button><button className={quietButtonClass} onClick={() => decide(request, 'Declined')}><X className="size-3.5" /> Decline</button></div> : null}</article>
    })}</div>}
    <Notice>Request decisions are prototype actions stored locally in this browser. They do not verify listing ownership or notify another business.</Notice>
  </div>
}

export function BookingsPage() {
  const state = useWorkspaceState()
  const bookings = state.bookings.map((booking) => ({ ...booking, asset: state.assets.find((asset) => asset.id === booking.assetId) })).sort((a, b) => a.startDate.localeCompare(b.startDate))
  return <div className="space-y-8"><PageHeading eyebrow="AssetLoop / Operations" title="Bookings" description="Review approved rental activity, including reserved quantities, agreed dates and current booking status." /><div className="grid gap-3 sm:grid-cols-3">{[{ label: 'Upcoming', value: bookings.filter((b) => b.status === 'Upcoming').length, icon: CalendarDays }, { label: 'Active', value: bookings.filter((b) => b.status === 'Active').length, icon: Clock3 }, { label: 'Completed', value: bookings.filter((b) => b.status === 'Completed').length, icon: Activity }].map((item) => <div key={item.label} className="border border-[#2b2b2b]/20 p-4"><item.icon className="size-4 text-[#2b2b2b]" /><p className="mt-3 text-2xl font-semibold text-[#0d0d0d]">{item.value}</p><p className="mt-1 text-xs text-[#2b2b2b]">{item.label}</p></div>)}</div>
    {bookings.length === 0 ? <Empty title="No confirmed bookings" detail="When a RENT request is approved in Requests, its reservation appears here and reduces availability for overlapping dates." /> : <div className="divide-y divide-[#2b2b2b]/15 border-y border-[#2b2b2b]/20">{bookings.map((booking) => <article key={booking.id} className="flex flex-wrap items-center justify-between gap-4 py-5"><div><h2 className="text-sm font-semibold text-[#0d0d0d]">{booking.asset?.title ?? 'Removed asset'}</h2><p className="mt-1 text-xs text-[#2b2b2b]">{booking.quantity} unit(s) · {booking.startDate} – {booking.endDate}</p></div><div className="flex items-center gap-2"><Status>{booking.status}</Status>{booking.status !== 'Completed' && booking.status !== 'Cancelled' ? <button className={quietButtonClass} onClick={() => updateWorkspaceState((current) => ({ ...current, bookings: current.bookings.map((item) => item.id === booking.id ? { ...item, status: 'Completed' } : item) }))}>Mark completed</button> : null}</div></article>)}</div>}
  </div>
}

export function AnalyticsPage() {
  const state = useWorkspaceState()
  const activeQuantity = state.bookings.filter((booking) => booking.status !== 'Cancelled' && booking.status !== 'Completed').reduce((sum, booking) => sum + booking.quantity, 0)
  const totalQuantity = state.assets.reduce((sum, asset) => sum + asset.quantity, 0)
  const stats = [{ label: 'Listed assets', value: state.assets.length }, { label: 'Total units listed', value: totalQuantity }, { label: 'Reserved units', value: activeQuantity }, { label: 'Requests', value: state.requests.length }]
  return <div className="space-y-8"><PageHeading eyebrow="AssetLoop / Intelligence" title="Analytics" description="A live summary of the records saved in this browser. Figures are calculated from actual prototype activity, not sample metrics." /><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{stats.map((item) => <div key={item.label} className="border border-[#2b2b2b]/20 p-5"><p className="text-3xl font-semibold text-[#0d0d0d]">{item.value}</p><p className="mt-2 text-xs text-[#2b2b2b]">{item.label}</p></div>)}</div><section className="space-y-3"><h2 className="text-base font-semibold text-[#0d0d0d]">Utilization by path</h2>{(['RENT', 'SELL', 'REUSE'] as const).map((path) => <div key={path} className="flex items-center justify-between border-b border-[#2b2b2b]/15 py-3"><span className="text-xs font-semibold">{path}</span><span className="text-xs text-[#2b2b2b]">{state.assets.filter((asset) => asset.path === path).length} listings</span></div>)}</section></div>
}

export function SettingsPage() {
  const state = useWorkspaceState()
  return <div className="space-y-8"><PageHeading eyebrow="AssetLoop / Workspace" title="Settings" description="Manage local prototype data and understand where it is stored." /><section className="space-y-3 border border-[#2b2b2b]/20 p-5"><h2 className="text-base font-semibold text-[#0d0d0d]">Browser workspace</h2><p className="text-xs leading-6 text-[#2b2b2b]">AssetLoop currently stores {state.assets.length} asset(s), {state.requirements.length} requirement(s), {state.requests.length} request(s) and {state.bookings.length} booking(s) in this browser's local storage.</p><LocalDataNote /><button className={quietButtonClass} onClick={() => { if (window.confirm('Clear all AssetLoop data saved in this browser? This cannot be undone.')) updateWorkspaceState(() => ({ assets: [], requirements: [], requests: [], bookings: [] })) }}>Clear local workspace data</button></section></div>
}
