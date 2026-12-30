import { useState, type FormEvent } from 'react'
import { ArrowRight, Check, Plus, Sparkles, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  ASSET_CATEGORIES, matchRequirement, validateRequirement,
  type AssetCategory, type AssetCondition, type Requirement, type RequirementItem, type UtilizationPath,
} from '@/features/workspace/domain'
import { updateWorkspaceState, useWorkspaceState } from '@/features/workspace/store'
import { Empty, Field, Notice, PageHeading, Status } from '@/components/workspace/WorkspacePrimitives'
import { fetchSharedAssets, createRequirementRecord, createAssetRequest } from '@/features/workspace/api'

const fieldClass = 'h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30'
const buttonClass = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-colors hover:bg-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50'
const quietButtonClass = 'inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50'

function formatMoney(value: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(value)
  } catch {
    return `${currency} ${value.toLocaleString()}`
  }
}
function today() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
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
    const budgetCap = item.budget === null || match.asset.price <= 0 || match.asset.currency !== item.currency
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
    <PageHeading eyebrow="AssetLoop / Intelligence" title="SmartMatch" description="Turn operational demand into a structured requirement. Compare available supply item by item, understand fit signals and send allocation requests to suppliers." action={<Link to="/app/marketplace" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Browse marketplace <ArrowRight className="size-3.5" aria-hidden="true" /></Link>} />
    <section className="grid gap-3 sm:grid-cols-3" aria-label="How SmartMatch works">
      <article className="surface-panel p-4 sm:p-5"><p className="editorial-eyebrow">01 / Define</p><h2 className="mt-2 text-sm font-semibold text-foreground">Describe the need</h2><p className="mt-2 text-xs leading-5 text-muted-foreground">Set dates, location and item-level quantities, conditions and budgets.</p></article>
      <article className="surface-panel p-4 sm:p-5"><p className="editorial-eyebrow">02 / Evaluate</p><h2 className="mt-2 text-sm font-semibold text-foreground">Review matching supply</h2><p className="mt-2 text-xs leading-5 text-muted-foreground">See deterministic fit scores with satisfied criteria and warnings.</p></article>
      <article className="surface-panel p-4 sm:p-5"><p className="editorial-eyebrow">03 / Request</p><h2 className="mt-2 text-sm font-semibold text-foreground">Ask suppliers</h2><p className="mt-2 text-xs leading-5 text-muted-foreground">Send item-level allocation requests. Supplier approval is required.</p></article>
    </section>
    <form onSubmit={submit} className="surface-panel space-y-6 p-5 sm:p-7">
      <div><h2 className="text-lg font-semibold text-foreground">Build a requirement</h2><p className="mt-1 text-xs text-muted-foreground">Add multiple asset types with their own quantities, utilization paths and constraints.</p></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Requirement title" error={errors.title}><input className={fieldClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Equipment for a two-day workshop" /></Field>
        <Field label="Required location" error={errors.location}><input className={fieldClass} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="City or service area" /></Field>
        <Field label="Start date"><input className={fieldClass} type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></Field>
        <Field label="End date" error={errors.endDate}><input className={fieldClass} type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></Field>
        <Field label="Contact name" error={errors.requesterName}><input className={fieldClass} value={form.requesterName} onChange={(e) => setForm({ ...form, requesterName: e.target.value })} /></Field>
        <Field label="Contact email" error={errors.requesterEmail}><input className={fieldClass} type="email" value={form.requesterEmail} onChange={(e) => setForm({ ...form, requesterEmail: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Field label="Additional specifications"><textarea className="min-h-20 w-full border border-[#2b2b2b]/25 bg-background p-3 text-xs" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Shared delivery, compatibility or handover constraints." /></Field></div>
      </div>

      <section className="space-y-4 border-t border-border pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-semibold text-foreground">Required items</h3><p className="mt-1 text-xs text-muted-foreground">{form.items.length} of 20 items</p></div><button type="button" className={quietButtonClass} onClick={addItem} disabled={form.items.length >= 20}><Plus className="size-3.5" /> Add item</button></div>
        {form.items.map((item, index) => <article key={index} className="space-y-3 rounded-lg border border-border bg-background p-4">
          <div className="flex items-center justify-between gap-3"><h4 className="text-xs font-semibold text-foreground">Item {index + 1}</h4><button type="button" className={quietButtonClass} onClick={() => setForm((current) => ({ ...current, items: current.items.filter((_, itemIndex) => itemIndex !== index) }))} disabled={form.items.length === 1}><Trash2 className="size-3.5" /> Remove</button></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Item name"><input className={fieldClass} value={item.label} onChange={(e) => updateItem(index, { label: e.target.value })} placeholder="e.g. Projector" /></Field>
            <Field label="Category"><select className={fieldClass} value={item.category} onChange={(e) => updateItem(index, { category: e.target.value as AssetCategory })}>{ASSET_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></Field>
            <Field label="Utilization path"><select className={fieldClass} value={item.path} onChange={(e) => updateItem(index, { path: e.target.value as UtilizationPath })}><option>RENT</option><option>SELL</option><option>REUSE</option></select></Field>
            <Field label="Quantity required"><input className={fieldClass} type="number" min="1" step="1" value={item.quantity} onChange={(e) => updateItem(index, { quantity: e.target.value })} /></Field>
            <Field label="Minimum condition"><select className={fieldClass} value={item.condition} onChange={(e) => updateItem(index, { condition: e.target.value as AssetCondition | 'Any' })}><option>Any</option><option>New</option><option>Good</option><option>Fair</option><option>Needs repair</option></select></Field>
            <Field label="Maximum budget (INR)"><input className={fieldClass} type="number" min="0" step="1" value={item.budget} onChange={(e) => updateItem(index, { budget: e.target.value })} placeholder="Optional" /></Field>
          </div>
        </article>)}
        {errors.items ? <p className="text-xs text-foreground" role="alert">{errors.items}</p> : null}
      </section>
      <button className={buttonClass} type="submit" disabled={submitting}><Sparkles className="size-4" /> {submitting ? 'Saving requirement…' : 'Find matching assets'}</button>
    </form>

    {requesterAccessKey ? <section className="space-y-3 surface-panel p-5"><h2 className="text-sm font-semibold text-foreground">Your requester history access key</h2><p className="text-xs leading-5 text-muted-foreground">Save this key somewhere private. It is shown only once and lets you retrieve this requirement and its supplier responses from another device. Anyone with the key can view this request history.</p><code className="block break-all rounded-lg bg-secondary p-3 text-xs text-foreground">{requesterAccessKey}</code><div className="flex flex-wrap gap-2"><button type="button" className={buttonClass} onClick={async () => { try { await navigator.clipboard.writeText(requesterAccessKey); setNotice("Requester access key copied.") } catch { setNotice("Clipboard access is unavailable. Select and copy the key manually.") } }}>Copy requester key</button><button type="button" className={quietButtonClass} onClick={() => setRequesterAccessKey('')}>I saved it</button></div></section> : null}

    {notice ? <p role="status" className="rounded-lg border border-border bg-card p-3 text-xs text-foreground">{notice}</p> : null}
    {requirement ? <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Matching results</p><h2 className="mt-1 text-xl font-semibold text-foreground">Supply matched to each required item</h2><p className="mt-1 text-xs text-muted-foreground">Each item is evaluated separately. A listing match is not a booking or a guarantee of fulfilment.</p></div><button type="button" className={quietButtonClass} onClick={() => { setRequirement(null); setMatches([]); setNotice('') }}>New requirement</button></div>
      {matches.map((group) => <section key={group.item.id} className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2"><div><h3 className="text-sm font-semibold text-foreground">{group.item.label}</h3><p className="mt-1 text-xs text-muted-foreground">{group.item.category} · {group.item.path} · {group.item.quantity} required</p><p className="mt-1 text-[11px] text-muted-foreground">{requestedForItem(group.item.id)} unit(s) requested from suppliers in this browser; approvals determine confirmed fulfilment.</p></div><Status>{`${group.matches.length} ${group.matches.length === 1 ? 'match' : 'matches'}`}</Status></div>
        {group.matches.length === 0 ? <Empty title="No available matches for this item" detail="Try adjusting this item's quantity, condition, budget or utilization path." /> :
        <div className="space-y-3">{group.matches.map((match) => <article key={match.asset.id} className="surface-panel p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h4 className="text-base font-semibold text-foreground">{match.asset.title}</h4><p className="mt-1 text-xs text-muted-foreground">{match.asset.category} · {match.asset.location} · {formatMoney(match.asset.price, match.asset.currency)} / unit</p></div><div className="text-right"><p className="text-xl font-semibold text-foreground">{match.score}<span className="text-xs font-normal">/100</span></p><p className="text-[10px] uppercase text-muted-foreground">Fit score</p></div></div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2"><div><p className="text-[10px] font-semibold uppercase text-muted-foreground">Satisfied</p>{match.reasons.map((reason) => <p key={reason} className="mt-1 flex items-center gap-2 text-xs"><Check className="size-3" />{reason}</p>)}</div><div><p className="text-[10px] font-semibold uppercase text-muted-foreground">Needs review</p>{match.warnings.length ? match.warnings.map((warning) => <p key={warning} className="mt-1 text-xs text-muted-foreground">• {warning}</p>) : <p className="mt-1 text-xs">No fit warnings.</p>}</div></div>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-border pt-3"><div className="space-y-2"><p className="text-xs text-muted-foreground">{match.availableQuantity} units available for selected dates</p><Field label="Request quantity"><input className={fieldClass + ' w-28'} type="number" min="1" max={maxRequestableQuantity(match, group.item)} step="1" value={allocationQuantities[`${group.item.id}:${match.asset.id}`] ?? String(maxRequestableQuantity(match, group.item))} onChange={(event) => setAllocationQuantities((current) => ({ ...current, [`${group.item.id}:${match.asset.id}`]: event.target.value }))} /></Field></div><button className={buttonClass} disabled={state.requests.some((request) => request.requirementId === requirement.id && request.requirementItemId === group.item.id && request.assetId === match.asset.id && request.status !== 'Cancelled') || maxRequestableQuantity(match, group.item) < 1} onClick={() => sendRequest(match, group.item, Number(allocationQuantities[`${group.item.id}:${match.asset.id}`] ?? maxRequestableQuantity(match, group.item)))}>{state.requests.some((request) => request.requirementId === requirement.id && request.requirementItemId === group.item.id && request.assetId === match.asset.id && request.status !== 'Cancelled') ? 'Request submitted' : 'Send request'} <ArrowRight className="size-3.5" /></button></div>
        </article>)}</div>}
      </section>)}
    </section> : <Notice>SmartMatch evaluates each item in your requirement against published marketplace listings. Requests are submitted separately for each selected item and listing.</Notice>}
  </div>
}
