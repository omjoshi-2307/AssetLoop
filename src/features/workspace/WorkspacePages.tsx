import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  Activity, ArrowRight, CalendarDays, Check, CircleHelp, Clock3,
  MapPin, Package, Plus, Search, Sparkles, Trash2,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  ASSET_CATEGORIES, matchRequirement,
  validateAsset, validateRequirement,
  type AssetCategory, type AssetCondition, type Requirement, type RequirementItem, type UtilizationPath,
} from './domain'
import { updateWorkspaceState, useWorkspaceState } from './store'
import { fetchSharedAssets, createAssetListing, createRequirementRecord, createAssetRequest, fetchOwnerRequests, decideOwnerRequest, createOwnerBooking, fetchOwnerBookings, updateOwnerBooking, fetchRequesterHistory, type OwnerRequest, type OwnerBooking, type RequesterHistory } from './api'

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
  return <p className="text-[10px] leading-5 text-[#2b2b2b]">Requirements, requests and booking workspace details are cached in this browser. Published listings are shared through the database.</p>
}
function today() {
  return new Date().toISOString().slice(0, 10)
}

export function AssetsPage() {
  const state = useWorkspaceState()
  const [open, setOpen] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [ownerAccessKey, setOwnerAccessKey] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    title: '', description: '', category: 'Computing equipment' as AssetCategory,
    path: 'RENT' as UtilizationPath, quantity: '1', condition: 'Good' as AssetCondition,
    location: '', price: '', currency: 'INR', availableFrom: today(),
    availableTo: today(), contactName: '', contactEmail: '',
  })
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = { ...form, quantity: Number(form.quantity), price: Number(form.price) }
    const validation = validateAsset(input)
    setErrors(validation.errors)
    if (!validation.valid || submitting) return
    setSubmitting(true)
    try {
      const created = await createAssetListing({
        ...input, title: input.title.trim(), description: input.description.trim(),
        location: input.location.trim(), contactName: input.contactName.trim(),
        contactEmail: input.contactEmail.trim(),
      })
      updateWorkspaceState((current) => ({ ...current, assets: [created.asset, ...current.assets] }))
      setOwnerAccessKey(created.ownerAccessKey)
      setMessage('Asset listing published. Save the owner access key now; it is shown only once.')
      setOpen(false)
      setForm({ title: '', description: '', category: 'Computing equipment', path: 'RENT', quantity: '1', condition: 'Good', location: '', price: '', currency: 'INR', availableFrom: today(), availableTo: today(), contactName: '', contactEmail: '' })
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The listing could not be published. Please try again.')
    } finally { setSubmitting(false) }
  }
  return <div className="space-y-8">
    <PageHeading eyebrow="AssetLoop / Operations" title="Published assets" description="Browse active business resources available across the shared AssetLoop marketplace. Owner-only listing controls are not enabled in this no-account version." action={<button className={buttonClass} onClick={() => setOpen((value) => !value)}><Plus className="size-4" /> Add asset</button>} />
    <Notice>Published listings are saved in the shared AssetLoop database. Owner contact details are kept out of public marketplace responses.</Notice>
    {message ? <p role="status" className="text-xs font-semibold text-[#0d0d0d]">{message}</p> : null}
    {ownerAccessKey ? <section className="space-y-3 border border-[#2b2b2b]/30 p-5"><h2 className="text-sm font-semibold text-[#0d0d0d]">Your one-time owner access key</h2><p className="text-xs leading-5 text-[#2b2b2b]">This key controls requests for the listing you just created. Anyone who has it can approve or decline those requests. Store it somewhere private; AssetLoop cannot show it again.</p><code className="block break-all bg-[#e6e6e6] p-3 text-xs text-[#0d0d0d]">{ownerAccessKey}</code><div className="flex flex-wrap gap-2"><button className={buttonClass} onClick={() => navigator.clipboard.writeText(ownerAccessKey)}>Copy owner key</button><button className={quietButtonClass} onClick={() => setOwnerAccessKey('')}>I saved it</button></div></section> : null}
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
      <div className="flex flex-wrap gap-2"><button className={buttonClass} type="submit" disabled={submitting}>{submitting ? 'Publishing…' : 'Publish listing'}</button><button className={quietButtonClass} type="button" onClick={() => setOpen(false)}>Cancel</button></div>
    </form> : null}
    <section className="space-y-4"><div className="flex items-end justify-between"><div><h2 className="text-base font-semibold text-[#0d0d0d]">Published inventory</h2><p className="mt-1 text-xs text-[#2b2b2b]">{state.assets.length} listing{state.assets.length === 1 ? '' : 's'} in this workspace</p></div></div>
      {state.assets.length === 0 ? <Empty title="No assets listed yet" detail="Add your first underused business resource. It will be published to the shared marketplace." /> :
      <div className="divide-y divide-[#2b2b2b]/15 border-y border-[#2b2b2b]/20">{state.assets.map((asset) => <article key={asset.id} className="grid gap-3 py-5 sm:grid-cols-[1fr_auto]"><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold text-[#0d0d0d]">{asset.title}</h3><Status>{asset.path}</Status><Status>{asset.condition}</Status></div><p className="mt-2 text-xs leading-5 text-[#2b2b2b]">{asset.description}</p><p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#2b2b2b]"><span>{asset.category}</span><span>{asset.quantity} units</span><span><MapPin className="mr-1 inline size-3" />{asset.location}</span><span>{asset.availableFrom} – {asset.availableTo}</span></p></div><div className="flex items-start gap-3 sm:flex-col sm:items-end"><p className="text-sm font-semibold text-[#0d0d0d]">{formatMoney(asset.price, asset.currency)} <span className="text-[10px] font-normal text-[#2b2b2b]">/ unit</span></p><Status>Published</Status></div></article>)}</div>}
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
    asset.availableQuantity > 0 && asset.availableTo >= today() &&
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
    {results.length === 0 ? <Empty title="No matching listings" detail="Try changing your search or filters, or publish an asset listing to the shared marketplace." /> :
      <div className="grid gap-4 md:grid-cols-2">{results.map((asset) => <article key={asset.id} className="flex flex-col border border-[#2b2b2b]/20 p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#2b2b2b]">{asset.category}</p><h3 className="mt-2 text-lg font-semibold text-[#0d0d0d]">{asset.title}</h3></div><Status>{asset.path}</Status></div><p className="mt-3 text-xs leading-6 text-[#2b2b2b]">{asset.description}</p><div className="mt-4 grid grid-cols-2 gap-3 border-y border-[#2b2b2b]/15 py-3 text-xs"><p><span className="block text-[10px] uppercase text-[#2b2b2b]">Quantity</span><strong className="mt-1 block">{asset.availableQuantity} / {asset.quantity} available</strong></p><p><span className="block text-[10px] uppercase text-[#2b2b2b]">Condition</span><strong className="mt-1 block">{asset.condition}</strong></p><p><span className="block text-[10px] uppercase text-[#2b2b2b]">Location</span><strong className="mt-1 block">{asset.location}</strong></p><p><span className="block text-[10px] uppercase text-[#2b2b2b]">Price / unit</span><strong className="mt-1 block">{formatMoney(asset.price, asset.currency)}</strong></p></div><p className="mt-3 text-[10px] text-[#2b2b2b]">Available {asset.availableFrom} through {asset.availableTo}</p><div className="mt-4 flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-[#2b2b2b]">Owner contact details are private</span><Link className={quietButtonClass} to="/app/smartmatch">Create requirement <ArrowRight className="size-3" /></Link></div></article>)}</div>}
    <p className="text-[10px] leading-5 text-[#2b2b2b]">Marketplace inventory is loaded from the shared database.</p>
  </div>
}

export function SmartMatchPage() {
  const state = useWorkspaceState()
  const [requirement, setRequirement] = useState<Requirement | null>(null)
  const [matches, setMatches] = useState<Array<{ item: RequirementItem; matches: ReturnType<typeof matchRequirement> }>>([])
  const [allocationQuantities, setAllocationQuantities] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState('')
  const [requesterAccessKey, setRequesterAccessKey] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    title: '', location: '', startDate: today(), endDate: today(), notes: '',
    requesterName: '', requesterEmail: '',
    items: [{ label: 'Primary item', category: 'Computing equipment' as AssetCategory, path: 'RENT' as UtilizationPath, quantity: '1', condition: 'Any' as AssetCondition | 'Any', budget: '', currency: 'INR' }],
  })

  function updateItem(index: number, updates: Partial<typeof form.items[number]>) {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => itemIndex === index ? { ...item, ...updates } : item),
    }))
  }

  function addItem() {
    if (form.items.length >= 20) return
    setForm((current) => ({
      ...current,
      items: [...current.items, {
        label: '', category: 'Computing equipment', path: 'RENT',
        quantity: '1', condition: 'Any', budget: '', currency: 'INR',
      }],
    }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const first = form.items[0]
    const items = form.items.map((item) => ({
      label: item.label.trim(),
      category: item.category,
      path: item.path,
      quantity: Number(item.quantity),
      condition: item.condition,
      budget: item.budget.trim() ? Number(item.budget) : null,
      currency: item.currency,
    }))
    const input = {
      title: form.title.trim(),
      category: first.category,
      path: first.path,
      quantity: Number(first.quantity),
      condition: first.condition,
      location: form.location.trim(),
      budget: first.budget.trim() ? Number(first.budget) : null,
      currency: first.currency,
      startDate: form.startDate,
      endDate: form.endDate,
      notes: form.notes.trim(),
      requesterName: form.requesterName.trim(),
      requesterEmail: form.requesterEmail.trim(),
      items,
    }
    const validation = validateRequirement({ ...input, items: undefined })
    const itemError = items.length < 1 || items.length > 20
      ? 'Add between 1 and 20 items.'
      : items.some((item) => item.label.length < 2 || !Number.isSafeInteger(item.quantity) || item.quantity < 1 ||
          (item.budget !== null && (!Number.isFinite(item.budget) || item.budget < 0)))
        ? 'Each item needs a name, a whole-number quantity and a valid optional budget.'
        : ''
    const nextErrors = { ...validation.errors, ...(itemError ? { items: itemError } : {}) }
    setErrors(nextErrors)
    if (!validation.valid || itemError || submitting) return

    setSubmitting(true)
    try {
      const createdResult = await createRequirementRecord(input)
      const created = createdResult.requirement
      setRequesterAccessKey(createdResult.requesterAccessKey ?? '')
      const dateMatchedAssets = await fetchSharedAssets(created.startDate, created.endDate)
      const localDrafts = state.assets.filter((asset) => asset.storageScope !== 'shared')
      const matchingAssets = [...dateMatchedAssets, ...localDrafts]
      updateWorkspaceState((current) => ({
        ...current,
        requirements: [created, ...current.requirements],
        assets: [...dateMatchedAssets, ...current.assets.filter((asset) => asset.storageScope !== 'shared')],
      }))
      const itemMatches = (created.items || []).map((item) => ({
        item,
        matches: matchRequirement({
          ...created,
          id: created.id,
          category: item.category,
          path: item.path,
          quantity: item.quantity,
          condition: item.condition,
          budget: item.budget,
          currency: item.currency,
        }, {
          ...state,
          requirements: [created, ...state.requirements],
          assets: matchingAssets,
        }),
      }))
      setRequirement(created)
      setMatches(itemMatches)
      setNotice(createdResult.requesterAccessKey
        ? 'Requirement saved. Each item has been matched independently against published inventory.'
        : 'Requirement saved, but requester history is not enabled until the database migration is applied. This requirement has no cross-device access key yet.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The requirement could not be saved. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function requestedForItem(itemId: string) {
    if (!requirement) return 0
    return state.requests
      .filter((request) => request.requirementId === requirement.id &&
        request.requirementItemId === itemId &&
        request.status !== 'Cancelled' && request.status !== 'Declined')
      .reduce((total, request) => total + request.quantity, 0)
  }

  function maxRequestableQuantity(match: (typeof matches)[number]['matches'][number], item: RequirementItem) {
    const remaining = Math.max(0, item.quantity - requestedForItem(item.id))
    const budgetCap = item.budget === null || match.asset.price <= 0
      ? remaining
      : Math.floor(item.budget / match.asset.price)
    return Math.max(0, Math.min(match.availableQuantity, remaining, budgetCap))
  }

  async function sendRequest(match: (typeof matches)[number]['matches'][number], item: RequirementItem, requestQuantity: number) {
    if (!requirement) return
    const existingRequest = state.requests.find((request) =>
      request.requirementId === requirement.id &&
      request.requirementItemId === item.id &&
      request.assetId === match.asset.id
    )
    const alreadySent = Boolean(existingRequest)
    if (alreadySent) {
      setNotice('A request for this item and listing has already been submitted.')
      return
    }
    if (match.asset.storageScope !== 'shared') {
      setNotice('This is a browser-local draft. Only published shared listings can receive a backend request.')
      return
    }
    const remainingQuantity = Math.max(0, item.quantity - requestedForItem(item.id))
    if (!Number.isSafeInteger(requestQuantity) || requestQuantity < 1 ||
        requestQuantity > match.availableQuantity || requestQuantity > remainingQuantity) {
      setNotice('Choose a whole-number quantity within this listing’s availability and the item’s remaining demand.')
      return
    }
    try {
      const request = await createAssetRequest({
        assetId: match.asset.id,
        requirementId: requirement.id,
        requirementItemId: item.id,
        quantity: requestQuantity,
        startDate: requirement.startDate,
        endDate: requirement.endDate,
        message: requirement.notes,
      })
      updateWorkspaceState((current) => ({ ...current, requests: [request, ...current.requests] }))
      setNotice(`${requestQuantity} unit(s) requested for “${item.label}”. The supplier must approve the allocation before it counts as confirmed.`)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The request could not be submitted. Please try again.')
    }
  }

  return <div className="space-y-8">
    <PageHeading eyebrow="AssetLoop / Intelligence" title="SmartMatch" description="Describe everything your business needs in one request. AssetLoop evaluates each item independently and explains the available supply." />
    <form onSubmit={submit} className="space-y-5 border border-[#2b2b2b]/20 p-5 sm:p-7">
      <div><h2 className="text-lg font-semibold text-[#0d0d0d]">Build a requirement</h2><p className="mt-1 text-xs text-[#2b2b2b]">Add multiple asset types with their own quantities, utilization paths and constraints.</p></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Requirement title" error={errors.title}><input className={fieldClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Equipment for a two-day workshop" /></Field>
        <Field label="Required location" error={errors.location}><input className={fieldClass} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="City or service area" /></Field>
        <Field label="Start date"><input className={fieldClass} type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></Field>
        <Field label="End date" error={errors.endDate}><input className={fieldClass} type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></Field>
        <Field label="Contact name" error={errors.requesterName}><input className={fieldClass} value={form.requesterName} onChange={(e) => setForm({ ...form, requesterName: e.target.value })} /></Field>
        <Field label="Contact email" error={errors.requesterEmail}><input className={fieldClass} type="email" value={form.requesterEmail} onChange={(e) => setForm({ ...form, requesterEmail: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Field label="Additional specifications"><textarea className="min-h-20 w-full border border-[#2b2b2b]/25 bg-white p-3 text-xs" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Shared delivery, compatibility or handover constraints." /></Field></div>
      </div>

      <section className="space-y-4 border-t border-[#2b2b2b]/15 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-semibold text-[#0d0d0d]">Required items</h3><p className="mt-1 text-xs text-[#2b2b2b]">{form.items.length} of 20 items</p></div><button type="button" className={quietButtonClass} onClick={addItem} disabled={form.items.length >= 20}><Plus className="size-3.5" /> Add item</button></div>
        {form.items.map((item, index) => <article key={index} className="space-y-3 border border-[#2b2b2b]/20 p-4">
          <div className="flex items-center justify-between gap-3"><h4 className="text-xs font-semibold text-[#0d0d0d]">Item {index + 1}</h4><button type="button" className={quietButtonClass} onClick={() => setForm((current) => ({ ...current, items: current.items.filter((_, itemIndex) => itemIndex !== index) }))} disabled={form.items.length === 1}><Trash2 className="size-3.5" /> Remove</button></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Item name"><input className={fieldClass} value={item.label} onChange={(e) => updateItem(index, { label: e.target.value })} placeholder="e.g. Projector" /></Field>
            <Field label="Category"><select className={fieldClass} value={item.category} onChange={(e) => updateItem(index, { category: e.target.value as AssetCategory })}>{ASSET_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></Field>
            <Field label="Utilization path"><select className={fieldClass} value={item.path} onChange={(e) => updateItem(index, { path: e.target.value as UtilizationPath })}><option>RENT</option><option>SELL</option><option>REUSE</option></select></Field>
            <Field label="Quantity required"><input className={fieldClass} type="number" min="1" step="1" value={item.quantity} onChange={(e) => updateItem(index, { quantity: e.target.value })} /></Field>
            <Field label="Minimum condition"><select className={fieldClass} value={item.condition} onChange={(e) => updateItem(index, { condition: e.target.value as AssetCondition | 'Any' })}><option>Any</option><option>New</option><option>Good</option><option>Fair</option><option>Needs repair</option></select></Field>
            <Field label="Maximum budget (INR)"><input className={fieldClass} type="number" min="0" step="1" value={item.budget} onChange={(e) => updateItem(index, { budget: e.target.value })} placeholder="Optional" /></Field>
          </div>
        </article>)}
        {errors.items ? <p className="text-xs text-[#0d0d0d]" role="alert">{errors.items}</p> : null}
      </section>
      <button className={buttonClass} type="submit" disabled={submitting}><Sparkles className="size-4" /> {submitting ? 'Saving requirement…' : 'Find matching assets'}</button>
    </form>

    {requesterAccessKey ? <section className="space-y-3 border border-[#2b2b2b]/30 p-5"><h2 className="text-sm font-semibold text-[#0d0d0d]">Your requester history access key</h2><p className="text-xs leading-5 text-[#2b2b2b]">Save this key somewhere private. It is shown only once and lets you retrieve this requirement and its supplier responses from another device. Anyone with the key can view this request history.</p><code className="block break-all bg-[#e6e6e6] p-3 text-xs text-[#0d0d0d]">{requesterAccessKey}</code><div className="flex flex-wrap gap-2"><button type="button" className={buttonClass} onClick={() => navigator.clipboard.writeText(requesterAccessKey)}>Copy requester key</button><button type="button" className={quietButtonClass} onClick={() => setRequesterAccessKey('')}>I saved it</button></div></section> : null}

    {notice ? <p role="status" className="border border-[#2b2b2b]/20 p-3 text-xs text-[#0d0d0d]">{notice}</p> : null}
    {requirement ? <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2b2b2b]">Matching results</p><h2 className="mt-1 text-xl font-semibold text-[#0d0d0d]">Supply matched to each required item</h2><p className="mt-1 text-xs text-[#2b2b2b]">Each item is evaluated separately. A listing match is not a booking or a guarantee of fulfilment.</p></div><button className={quietButtonClass} onClick={() => { setRequirement(null); setMatches([]); setNotice('') }}>New requirement</button></div>
      {matches.map((group) => <section key={group.item.id} className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2"><div><h3 className="text-sm font-semibold text-[#0d0d0d]">{group.item.label}</h3><p className="mt-1 text-xs text-[#2b2b2b]">{group.item.category} · {group.item.path} · {group.item.quantity} required</p><p className="mt-1 text-[11px] text-[#2b2b2b]">{requestedForItem(group.item.id)} unit(s) requested from suppliers in this browser; approvals determine confirmed fulfilment.</p></div><Status>{`${group.matches.length} ${group.matches.length === 1 ? 'match' : 'matches'}`}</Status></div>
        {group.matches.length === 0 ? <Empty title="No available matches for this item" detail="Try adjusting this item's quantity, condition, budget or utilization path." /> :
        <div className="space-y-3">{group.matches.map((match) => <article key={match.asset.id} className="border border-[#2b2b2b]/20 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h4 className="text-base font-semibold text-[#0d0d0d]">{match.asset.title}</h4><p className="mt-1 text-xs text-[#2b2b2b]">{match.asset.category} · {match.asset.location} · {formatMoney(match.asset.price, match.asset.currency)} / unit</p></div><div className="text-right"><p className="text-xl font-semibold text-[#0d0d0d]">{match.score}<span className="text-xs font-normal">/100</span></p><p className="text-[10px] uppercase text-[#2b2b2b]">Fit score</p></div></div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2"><div><p className="text-[10px] font-semibold uppercase text-[#2b2b2b]">Satisfied</p>{match.reasons.map((reason) => <p key={reason} className="mt-1 flex items-center gap-2 text-xs"><Check className="size-3" />{reason}</p>)}</div><div><p className="text-[10px] font-semibold uppercase text-[#2b2b2b]">Needs review</p>{match.warnings.length ? match.warnings.map((warning) => <p key={warning} className="mt-1 text-xs text-[#2b2b2b]">• {warning}</p>) : <p className="mt-1 text-xs">No fit warnings.</p>}</div></div>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-[#2b2b2b]/15 pt-3"><div className="space-y-2"><p className="text-xs text-[#2b2b2b]">{match.availableQuantity} units available for selected dates</p><Field label="Request quantity"><input className={fieldClass + ' w-28'} type="number" min="1" max={maxRequestableQuantity(match, group.item)} step="1" value={allocationQuantities[`${group.item.id}:${match.asset.id}`] ?? String(maxRequestableQuantity(match, group.item))} onChange={(event) => setAllocationQuantities((current) => ({ ...current, [`${group.item.id}:${match.asset.id}`]: event.target.value }))} /></Field></div><button className={buttonClass} disabled={state.requests.some((request) => request.requirementId === requirement.id && request.requirementItemId === group.item.id && request.assetId === match.asset.id && request.status !== 'Cancelled') || maxRequestableQuantity(match, group.item) < 1} onClick={() => sendRequest(match, group.item, Number(allocationQuantities[`${group.item.id}:${match.asset.id}`] ?? maxRequestableQuantity(match, group.item)))}>{state.requests.some((request) => request.requirementId === requirement.id && request.requirementItemId === group.item.id && request.assetId === match.asset.id && request.status !== 'Cancelled') ? 'Request submitted' : 'Send request'} <ArrowRight className="size-3.5" /></button></div>
        </article>)}</div>}
      </section>)}
    </section> : <Notice>SmartMatch evaluates each item in your requirement against published marketplace listings. Requests are submitted separately for each selected item and listing.</Notice>}
  </div>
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
