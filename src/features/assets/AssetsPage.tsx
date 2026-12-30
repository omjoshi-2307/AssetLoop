import { useState, type FormEvent } from 'react'
import {
  Check,
  ClipboardCopy,
  Grid2X2,
  List,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Empty,
  Field,
  Notice,
  PageHeading,
  Status,
} from '@/components/workspace/WorkspacePrimitives'
import {
  ASSET_CATEGORIES,
  validateAsset,
  type AssetCategory,
  type AssetCondition,
  type AssetPriceUnit,
  type AssetListing,
  type UtilizationPath,
} from '@/features/workspace/domain'
import { createAssetListing, fetchSharedAssets } from '@/features/workspace/api'
import { updateWorkspaceState, useWorkspaceBackendStatus, useWorkspaceState } from '@/features/workspace/store'
import { localDateString } from '@/lib/dates'
import { formatCurrency as formatMoney } from '@/lib/format'

type InventoryView = 'grid' | 'list'
type AvailabilityFilter = 'all' | 'available' | 'scheduled' | 'allocated' | 'ended'
type AssetForm = {
  title: string
  description: string
  category: AssetCategory
  path: UtilizationPath
  quantity: string
  condition: AssetCondition
  location: string
  price: string
  priceUnit: AssetPriceUnit
  currency: string
  availableFrom: string
  availableTo: string
  contactName: string
  contactEmail: string
}

const inputClass = 'h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30'
const selectClass = inputClass

function emptyForm(): AssetForm {
  const today = localDateString()
  return {
    title: '',
    description: '',
    category: 'Computing equipment',
    path: 'RENT',
    quantity: '1',
    condition: 'Good',
    location: '',
    price: '',
    priceUnit: 'per_day',
    currency: 'INR',
    availableFrom: today,
    availableTo: today,
    contactName: '',
    contactEmail: '',
  }
}

function availabilityOf(asset: AssetListing, today: string): AvailabilityFilter {
  if (today < asset.availableFrom) return 'scheduled'
  if (today > asset.availableTo) return 'ended'
  if ((asset.availableNowQuantity ?? asset.availableQuantity) <= 0) return 'allocated'
  return 'available'
}

function availabilityLabel(value: AvailabilityFilter): string {
  switch (value) {
    case 'available': return 'Available now'
    case 'scheduled': return 'Scheduled'
    case 'allocated': return 'Fully allocated'
    case 'ended': return 'Availability ended'
    default: return 'All availability'
  }
}

function Metric({
  label,
  value,
  detail,
}: {
  label: string
  value: string | number
  detail: string
}) {
  return (
    <div className="surface-panel min-w-0 p-4 sm:p-5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-[-0.055em] text-foreground tabular-nums">{value}</p>
      <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{detail}</p>
    </div>
  )
}

function AssetStatus({ asset, today }: { asset: AssetListing; today: string }) {
  const availability = availabilityOf(asset, today)
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold ${availability === 'available'
        ? 'border-emerald-800/20 bg-emerald-800/[0.06] text-emerald-900'
        : availability === 'allocated'
          ? 'border-amber-800/20 bg-amber-800/[0.06] text-amber-900'
          : 'border-border bg-secondary/45 text-muted-foreground'}`}
    >
      {availabilityLabel(availability)}
    </span>
  )
}

function AssetCard({ asset, today }: { asset: AssetListing; today: string }) {
  return (
    <article className="surface-panel flex h-full flex-col p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">{asset.category}</p>
          <h3 className="mt-2 line-clamp-2 text-base font-semibold tracking-tight text-foreground">{asset.title}</h3>
        </div>
        <Status>{asset.path}</Status>
      </div>
      <p className="mt-3 line-clamp-3 text-xs leading-6 text-muted-foreground">{asset.description}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <AssetStatus asset={asset} today={today} />
        <Status>{asset.condition}</Status>
        {asset.storageScope === 'local' ? <Status>Browser record</Status> : null}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 border-y border-border py-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Available units</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">{asset.availableQuantity}<span className="text-xs font-normal text-muted-foreground"> / {asset.quantity}</span></p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Price / unit</p>
          <p className="mt-1 text-sm font-semibold text-foreground">{formatMoney(asset.price, asset.currency)}</p>
          <p className="text-[10px] text-muted-foreground">{asset.priceUnit === 'per_day' ? 'per unit / day' : asset.priceUnit === 'per_week' ? 'per unit / week' : asset.priceUnit === 'per_30_days' ? 'per unit / 30 days' : asset.priceUnit === 'per_booking' ? 'per unit / booking' : 'per unit'}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
        <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{asset.location}</span>
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 text-[10px] text-muted-foreground">
        <span>{asset.availableFrom}</span>
        <span aria-hidden="true">—</span>
        <span>{asset.availableTo}</span>
      </div>
    </article>
  )
}

export function AssetsPage() {
  const state = useWorkspaceState()
  const backendStatus = useWorkspaceBackendStatus()
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<AssetForm>(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState('')
  const [ownerAccessKey, setOwnerAccessKey] = useState('')
  const [keyCopied, setKeyCopied] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [path, setPath] = useState('')
  const [availability, setAvailability] = useState<AvailabilityFilter>('all')
  const [view, setView] = useState<InventoryView>('grid')
  const [sort, setSort] = useState('recent')

  const today = localDateString()
  const assets = state.assets
  const availableUnits = assets.reduce((total, asset) => total + Math.max(0, asset.availableQuantity), 0)
  const totalUnits = assets.reduce((total, asset) => total + asset.quantity, 0)
  const activeListings = assets.filter((asset) => availabilityOf(asset, today) === 'available').length
  const scheduledListings = assets.filter((asset) => availabilityOf(asset, today) === 'scheduled').length

  const filteredAssets = (() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    return assets
      .filter((asset) => {
        const matchesQuery = !normalizedQuery || [
          asset.title,
          asset.description,
          asset.category,
          asset.location,
        ].some((value) => value.toLocaleLowerCase().includes(normalizedQuery))
        const matchesCategory = !category || asset.category === category
        const matchesPath = !path || asset.path === path
        const currentAvailability = availabilityOf(asset, today)
        const matchesAvailability = availability === 'all' || currentAvailability === availability
        return matchesQuery && matchesCategory && matchesPath && matchesAvailability
      })
      .sort((a, b) => {
        if (sort === 'name') return a.title.localeCompare(b.title)
        if (sort === 'quantity') return b.availableQuantity - a.availableQuantity
        if (sort === 'price-low') return a.price - b.price
        return b.createdAt.localeCompare(a.createdAt)
      })
  })()

  const hasFilters = Boolean(query || category || path || availability !== 'all')

  function updateForm<K extends keyof AssetForm>(key: K, value: AssetForm[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function resetFilters() {
    setQuery('')
    setCategory('')
    setPath('')
    setAvailability('all')
    setSort('recent')
  }

  async function refreshInventory() {
    setRefreshing(true)
    setNotice('')
    try {
      const sharedAssets = await fetchSharedAssets()
      updateWorkspaceState((current) => ({
        ...current,
        assets: [
          ...sharedAssets,
          ...current.assets.filter((asset) => asset.storageScope !== 'shared'),
        ],
      }))
      setNotice('Inventory refreshed from the shared marketplace.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Inventory could not be refreshed. Please try again.')
    } finally {
      setRefreshing(false)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      quantity: Number(form.quantity),
      price: Number(form.price),
      location: form.location.trim(),
      contactName: form.contactName.trim(),
      contactEmail: form.contactEmail.trim(),
    }
    const validation = validateAsset(input)
    setErrors(validation.errors)
    if (!validation.valid || submitting) return

    setSubmitting(true)
    setNotice('')
    try {
      const created = await createAssetListing(input)
      updateWorkspaceState((current) => ({
        ...current,
        assets: [created.asset, ...current.assets.filter((asset) => asset.id !== created.asset.id)],
      }))
      setOwnerAccessKey(created.ownerAccessKey)
      setKeyCopied(false)
      setNotice('Your listing is published. Save the owner access key before leaving this page.')
      setFormOpen(false)
      setForm(emptyForm())
      setErrors({})
      resetFilters()
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The listing could not be published. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function copyOwnerKey() {
    try {
      await navigator.clipboard.writeText(ownerAccessKey)
      setKeyCopied(true)
    } catch {
      setNotice('Clipboard access was unavailable. Select and copy the key manually.')
    }
  }

  return (
    <div className="space-y-9">
      <PageHeading
        eyebrow="AssetLoop / Operations"
        title="Asset inventory"
        description="Keep a clear view of published resources, available quantities and the ways each asset can be put back to work."
        action={
          <Button size="lg" onClick={() => setFormOpen((open) => !open)}>
            {formOpen ? <X data-icon="inline-start" /> : <Plus data-icon="inline-start" />}
            {formOpen ? 'Close form' : 'List an asset'}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Listings loaded" value={assets.length} detail="Shared and browser records" />
        <Metric label="Available now" value={activeListings} detail="Listings inside their availability window" />
        <Metric label="Available units" value={availableUnits.toLocaleString()} detail={`Across ${assets.length} loaded listings`} />
        <Metric label="Total inventory" value={totalUnits.toLocaleString()} detail={`${scheduledListings} scheduled listings`} />
      </div>

      {backendStatus === 'loading' ? (
        <div role="status" className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
          <span className="size-2 animate-pulse rounded-full bg-foreground/60" aria-hidden="true" />
          Syncing shared inventory…
        </div>
      ) : backendStatus === 'error' ? (
        <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-xs leading-6 text-foreground">
          The shared inventory could not be loaded. Any browser-cached records remain visible; refresh after checking the server connection.
        </div>
      ) : backendStatus === 'ready' ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="size-2 rounded-full bg-emerald-700" aria-hidden="true" />
            Shared inventory connected
          </p>
        </div>
      ) : null}

      {notice ? (
        <div role="status" className="rounded-lg border border-border bg-card px-4 py-3 text-xs leading-6 text-foreground">
          {notice}
        </div>
      ) : null}

      {ownerAccessKey ? (
        <section className="surface-panel space-y-4 p-5 sm:p-6" aria-labelledby="owner-key-title">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground">
              <Check className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id="owner-key-title" className="text-sm font-semibold text-foreground">Listing published — secure your owner key</h2>
              <p className="mt-1 max-w-2xl text-xs leading-6 text-muted-foreground">
                This one-time key authorizes owner actions for this listing. Anyone with the key can act on its requests. Store it privately; AssetLoop cannot display it again after you dismiss this panel.
              </p>
            </div>
          </div>
          <code className="block max-h-24 overflow-auto break-all rounded-lg bg-secondary p-3 text-xs text-foreground">{ownerAccessKey}</code>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={copyOwnerKey}>
              {keyCopied ? <Check data-icon="inline-start" /> : <ClipboardCopy data-icon="inline-start" />}
              {keyCopied ? 'Copied' : 'Copy owner key'}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setOwnerAccessKey('')}>I have saved it</Button>
          </div>
        </section>
      ) : null}

      {formOpen ? (
        <section className="surface-panel p-5 sm:p-7" aria-labelledby="create-listing-title">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <p className="editorial-eyebrow">New marketplace listing</p>
              <h2 id="create-listing-title" className="mt-2 text-xl font-semibold tracking-tight text-foreground">Describe your asset</h2>
              <p className="mt-2 text-xs leading-6 text-muted-foreground">Provide accurate availability, quantity and terms so requesters can assess the resource.</p>
            </div>
            <Button type="button" size="icon" variant="ghost" aria-label="Close listing form" onClick={() => setFormOpen(false)}>
              <X />
            </Button>
          </div>
          <form onSubmit={submit} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <Field label="Asset name" error={errors.title} errorId="asset-title-error">
                <Input id="asset-title" aria-describedby={errors.title ? "asset-title-error" : undefined} value={form.title} onChange={(event) => updateForm('title', event.target.value)} placeholder="e.g. Portable projector" aria-invalid={Boolean(errors.title)} />
              </Field>
              <Field label="Category">
                <select className={selectClass} value={form.category} onChange={(event) => updateForm('category', event.target.value as AssetCategory)}>
                  {ASSET_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
                </select>
              </Field>
              <Field label="Utilization path">
                <select className={selectClass} value={form.path} onChange={(event) => { const path = event.target.value as UtilizationPath; setForm((current) => ({ ...current, path, priceUnit: path === 'RENT' ? 'per_day' : 'per_unit' })) }}>
                  <option value="RENT">RENT · Temporary access</option>
                  <option value="SELL">SELL · Permanent transfer</option>
                  <option value="REUSE">REUSE · Extend useful life</option>
                </select>
              </Field>
              <Field label="Condition">
                <select className={selectClass} value={form.condition} onChange={(event) => updateForm('condition', event.target.value as AssetCondition)}>
                  {(['New', 'Good', 'Fair', 'Needs repair'] as const).map((item) => <option key={item}>{item}</option>)}
                </select>
              </Field>
              <Field label="Total quantity" error={errors.quantity} errorId="asset-quantity-error">
                <Input id="asset-quantity" aria-describedby={errors.quantity ? "asset-quantity-error" : undefined} type="number" min="1" step="1" value={form.quantity} onChange={(event) => updateForm('quantity', event.target.value)} aria-invalid={Boolean(errors.quantity)} />
              </Field>
              <Field label={form.path === 'RENT' ? 'Rental rate per unit (INR)' : 'Asking price / value per unit (INR)'} error={errors.price} errorId="asset-price-error">
                <Input id="asset-price" aria-describedby={errors.price ? "asset-price-error" : undefined} type="number" min="0" step="1" value={form.price} onChange={(event) => updateForm('price', event.target.value)} placeholder="0" aria-invalid={Boolean(errors.price)} />
              </Field>
              {form.path === 'RENT' ? (
                <Field label="Rental billing period" error={errors.priceUnit} errorId="asset-price-unit-error">
                  <select id="asset-price-unit" aria-invalid={Boolean(errors.priceUnit)} aria-describedby={errors.priceUnit ? "asset-price-unit-error" : undefined} className={selectClass} value={form.priceUnit} onChange={(event) => updateForm('priceUnit', event.target.value as AssetPriceUnit)}>
                    <option value="per_day">Per day</option>
                    <option value="per_week">Per week (7-day blocks)</option>
                    <option value="per_30_days">Per 30 days</option>
                    <option value="per_booking">One-time per booking (legacy pricing)</option>
                  </select>
                </Field>
              ) : null}
              <Field label="Location" error={errors.location} errorId="asset-location-error">
                <Input id="asset-location" aria-describedby={errors.location ? "asset-location-error" : undefined} value={form.location} onChange={(event) => updateForm('location', event.target.value)} placeholder="City or service area" aria-invalid={Boolean(errors.location)} />
              </Field>
              <Field label="Available from">
                <Input type="date" value={form.availableFrom} onChange={(event) => updateForm('availableFrom', event.target.value)} />
              </Field>
              <Field label="Available until" error={errors.availableTo} errorId="asset-available-to-error">
                <Input id="asset-available-to" aria-describedby={errors.availableTo ? "asset-available-to-error" : undefined} type="date" min={form.availableFrom} value={form.availableTo} onChange={(event) => updateForm('availableTo', event.target.value)} aria-invalid={Boolean(errors.availableTo)} />
              </Field>
              <Field label="Contact name" error={errors.contactName} errorId="asset-contact-name-error">
                <Input id="asset-contact-name" aria-describedby={errors.contactName ? "asset-contact-name-error" : undefined} value={form.contactName} onChange={(event) => updateForm('contactName', event.target.value)} aria-invalid={Boolean(errors.contactName)} />
              </Field>
              <Field label="Contact email" error={errors.contactEmail} errorId="asset-contact-email-error">
                <Input id="asset-contact-email" aria-describedby={errors.contactEmail ? "asset-contact-email-error" : undefined} type="email" value={form.contactEmail} onChange={(event) => updateForm('contactEmail', event.target.value)} aria-invalid={Boolean(errors.contactEmail)} />
              </Field>
              <div className="sm:col-span-2 xl:col-span-3">
                <Field label="Description" error={errors.description} errorId="asset-description-error">
                  <textarea
                    className="min-h-28 w-full resize-y rounded-lg border border-input bg-background p-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                    value={form.description}
                    onChange={(event) => updateForm('description', event.target.value)}
                    placeholder="Include specifications, included accessories and handover notes."
                    aria-invalid={Boolean(errors.description)}
                  />
                </Field>
              </div>
            </div>
            <Notice>Rental rates use the billing period selected above. Weekly and 30-day rates are rounded up to complete billing blocks. Sales and reuse values are one-time per unit.</Notice>
            <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-5">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Publishing…' : 'Publish listing'}
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      <section className="space-y-5" aria-labelledby="inventory-list-title">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="editorial-eyebrow">Resource catalogue</p>
            <h2 id="inventory-list-title" className="mt-1 text-xl font-semibold tracking-tight text-foreground">Published inventory</h2>
            <p className="mt-1 text-xs text-muted-foreground">{filteredAssets.length} of {assets.length} loaded listings</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={refreshInventory} disabled={refreshing}>
              <RefreshCw data-icon="inline-start" className={refreshing ? 'animate-spin' : ''} />
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </Button>
            <div className="flex items-center rounded-lg border border-border p-1" aria-label="Inventory layout">
              <Button type="button" size="icon-sm" variant={view === 'grid' ? 'secondary' : 'ghost'} aria-label="Grid view" aria-pressed={view === 'grid'} onClick={() => setView('grid')}>
                <Grid2X2 />
              </Button>
              <Button type="button" size="icon-sm" variant={view === 'list' ? 'secondary' : 'ghost'} aria-label="List view" aria-pressed={view === 'list'} onClick={() => setView('list')}>
                <List />
              </Button>
            </div>
          </div>
        </div>

        <div className="surface-panel grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.5fr)_repeat(3,minmax(140px,1fr))_auto]">
          <Field label="Search inventory">
            <span className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" aria-hidden="true" />
              <Input className="pl-9" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, details or location" />
            </span>
          </Field>
          <Field label="Category">
            <select className={selectClass} value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {ASSET_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </Field>
          <Field label="Utilization">
            <select className={selectClass} value={path} onChange={(event) => setPath(event.target.value)}>
              <option value="">All paths</option>
              <option value="RENT">RENT</option>
              <option value="SELL">SELL</option>
              <option value="REUSE">REUSE</option>
            </select>
          </Field>
          <Field label="Availability">
            <select className={selectClass} value={availability} onChange={(event) => setAvailability(event.target.value as AvailabilityFilter)}>
              <option value="all">All statuses</option>
              <option value="available">Available now</option>
              <option value="scheduled">Scheduled</option>
              <option value="allocated">Fully allocated</option>
              <option value="ended">Availability ended</option>
            </select>
          </Field>
          <Field label="Sort by">
            <select className={selectClass} value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="recent">Recently added</option>
              <option value="name">Name</option>
              <option value="quantity">Most available</option>
              <option value="price-low">Price: low to high</option>
            </select>
          </Field>
          {hasFilters ? (
            <div className="flex items-end">
              <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                <SlidersHorizontal data-icon="inline-start" />
                Clear filters
              </Button>
            </div>
          ) : null}
        </div>

        {assets.length === 0 ? (
          <Empty title="Your inventory is ready for its first listing" detail="Publish an underused resource to make it discoverable through the shared marketplace." />
        ) : filteredAssets.length === 0 ? (
          <Empty title="No listings match these filters" detail="Try a different search term or clear one or more filters to see the full inventory." />
        ) : view === 'grid' ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredAssets.map((asset) => <AssetCard key={asset.id} asset={asset} today={today} />)}
          </div>
        ) : (
          <div className="surface-panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b border-border bg-secondary/45 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Asset</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Path</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Availability</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Quantity</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Location</th>
                    <th scope="col" className="px-4 py-3 font-semibold text-right">Price / unit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredAssets.map((asset) => (
                    <tr key={asset.id} className="transition-colors hover:bg-secondary/30">
                      <td className="px-4 py-4">
                        <p className="font-semibold text-foreground">{asset.title}</p>
                        <p className="mt-1 text-[10px] text-muted-foreground">{asset.category} · {asset.condition}</p>
                      </td>
                      <td className="px-4 py-4"><Status>{asset.path}</Status></td>
                      <td className="px-4 py-4"><AssetStatus asset={asset} today={today} /></td>
                      <td className="px-4 py-4 tabular-nums text-foreground">{asset.availableQuantity} / {asset.quantity}</td>
                      <td className="px-4 py-4 text-muted-foreground">{asset.location}</td>
                      <td className="px-4 py-4 text-right font-semibold tabular-nums text-foreground">{formatMoney(asset.price, asset.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <p className="text-[10px] leading-5 text-muted-foreground">
          Inventory combines shared marketplace listings with any browser-local records. Availability labels are derived from each listing’s date window and reported available quantity; they are not a substitute for a final server-side reservation check.
        </p>
      </section>
    </div>
  )
}
