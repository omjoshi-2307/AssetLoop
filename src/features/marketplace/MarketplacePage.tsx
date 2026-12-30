import { useMemo, useState } from 'react'
import {
  ArrowUpRight,
  Grid2X2,
  List,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  ASSET_CATEGORIES,
  type AssetListing,
  type UtilizationPath,
} from '@/features/workspace/domain'
import { fetchSharedAssets } from '@/features/workspace/api'
import {
  updateWorkspaceState,
  useWorkspaceBackendStatus,
  useWorkspaceState,
} from '@/features/workspace/store'
import {
  Empty,
  Field,
  Notice,
  PageHeading,
  Status,
} from '@/components/workspace/WorkspacePrimitives'

type MarketplaceView = 'grid' | 'list'
type AvailabilityFilter = 'all' | 'available' | 'upcoming' | 'allocated'
type SortOrder = 'recent' | 'name' | 'quantity'

const controlClass = 'h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30'
const quietButtonClass = 'inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50'

function localDateValue(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function formatMoney(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(value)
  } catch {
    return `${currency} ${value.toLocaleString()}`
  }
}

function availabilityFor(asset: AssetListing, today: string): 'available' | 'upcoming' | 'allocated' | 'ended' {
  if (asset.availableFrom > today) return 'upcoming'
  if (asset.availableTo < today) return 'ended'
  return (asset.availableNowQuantity ?? asset.availableQuantity) > 0 ? 'available' : 'allocated'
}

function ListingCard({
  asset,
  today,
  view,
}: {
  asset: AssetListing
  today: string
  view: MarketplaceView
}) {
  const availability = availabilityFor(asset, today)

  return (
    <article
      className={`surface-panel group flex min-w-0 flex-col p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-sm ${view === 'list' ? 'md:grid md:grid-cols-[minmax(0,1fr)_minmax(13rem,0.7fr)] md:gap-6' : ''}`}
    >
      <div className="flex min-w-0 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{asset.category}</p>
            <h2 className="mt-2 line-clamp-2 text-lg font-semibold tracking-tight text-foreground">{asset.title}</h2>
          </div>
          <Status>{asset.path}</Status>
        </div>
        <p className={`mt-3 text-xs leading-6 text-muted-foreground ${view === 'grid' ? 'line-clamp-3' : 'line-clamp-2'}`}>{asset.description}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-border bg-secondary/45 px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">
            {availability === 'available' ? `Available now · ${asset.availableNowQuantity ?? asset.availableQuantity} units` : availability === 'upcoming' ? 'Upcoming' : availability === 'allocated' ? 'Fully allocated today' : 'Availability ended'}
          </span>
          <Status>{asset.condition}</Status>
        </div>
      </div>

      <div className={`mt-5 flex min-w-0 flex-col ${view === 'list' ? 'md:mt-0' : ''}`}>
        <div className="grid grid-cols-2 gap-3 border-y border-border py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Units for selected dates</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
              {asset.availableQuantity}<span className="text-xs font-normal text-muted-foreground"> / {asset.quantity}</span>
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Price / unit</p>
            <p className="mt-1 text-sm font-semibold text-foreground">{formatMoney(asset.price, asset.currency)}</p>
            <p className="text-[10px] text-muted-foreground">{asset.priceUnit === 'per_day' ? 'per unit / day' : asset.priceUnit === 'per_week' ? 'per unit / week' : asset.priceUnit === 'per_30_days' ? 'per unit / 30 days' : asset.priceUnit === 'per_booking' ? 'per unit / booking' : 'per unit'}</p>
          </div>
          <div className="col-span-2 flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{asset.location}</span>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[10px] leading-5 text-muted-foreground">
            {asset.availableFrom} <span aria-hidden="true">—</span> {asset.availableTo}
          </p>
          <Link
            to="/app/smartmatch"
            className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-foreground px-3 py-2 text-xs font-semibold text-background transition-colors hover:bg-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Create requirement
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}

export function MarketplacePage() {
  const state = useWorkspaceState()
  const backendStatus = useWorkspaceBackendStatus()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [path, setPath] = useState<UtilizationPath | ''>('')
  const [location, setLocation] = useState('')
  const [availability, setAvailability] = useState<AvailabilityFilter>('all')
  const [sort, setSort] = useState<SortOrder>('recent')
  const [view, setView] = useState<MarketplaceView>('grid')
  const [refreshing, setRefreshing] = useState(false)
  const [notice, setNotice] = useState('')
  const [dateStart, setDateStart] = useState(localDateValue())
  const [dateEnd, setDateEnd] = useState(localDateValue())
  const [appliedDateStart, setAppliedDateStart] = useState(localDateValue())
  const [appliedDateEnd, setAppliedDateEnd] = useState(localDateValue())

  const today = localDateValue()
  const publicListings = useMemo(
    () => state.assets.filter((asset) =>
      asset.storageScope !== 'local' &&
      asset.availableTo >= today,
    ),
    [state.assets, today],
  )

  const results = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    const normalizedLocation = location.trim().toLocaleLowerCase()

    return publicListings
      .filter((asset) => {
        const searchable = [asset.title, asset.description, asset.category, asset.location, asset.condition]
          .join(' ')
          .toLocaleLowerCase()
        const matchesQuery = !normalizedQuery || searchable.includes(normalizedQuery)
        const matchesCategory = !category || asset.category === category
        const matchesPath = !path || asset.path === path
        const matchesLocation = !normalizedLocation || asset.location.toLocaleLowerCase().includes(normalizedLocation)
        const listingAvailability = availabilityFor(asset, today)
        const matchesAvailability = availability === 'all' || listingAvailability === availability
        return matchesQuery && matchesCategory && matchesPath && matchesLocation && matchesAvailability
      })
      .sort((a, b) => {
        if (sort === 'name') return a.title.localeCompare(b.title)
        if (sort === 'quantity') return b.availableQuantity - a.availableQuantity
        return b.createdAt.localeCompare(a.createdAt)
      })
  }, [publicListings, query, category, path, location, availability, sort, today])

  const availableNowCount = publicListings.filter((asset) => availabilityFor(asset, today) === 'available').length
  const allocatedTodayCount = publicListings.filter((asset) => availabilityFor(asset, today) === 'allocated').length
  const upcomingCount = publicListings.filter((asset) => availabilityFor(asset, today) === 'upcoming').length
  const availableUnits = publicListings.reduce((total, asset) => total + asset.availableQuantity, 0)
  const hasFilters = Boolean(query.trim() || category || path || location.trim() || availability !== 'all')

  function resetFilters() {
    setQuery('')
    setCategory('')
    setPath('')
    setLocation('')
    setAvailability('all')
    setSort('recent')
  }

  async function refreshMarketplace(startDate = appliedDateStart, endDate = appliedDateEnd) {
    if (refreshing) return
    setRefreshing(true)
    setNotice('')
    try {
      if (!startDate || !endDate || endDate < startDate) {
        setNotice('Choose a valid availability date range.')
        return
      }
      const sharedAssets = await fetchSharedAssets(startDate, endDate)
      updateWorkspaceState((current) => ({
        ...current,
        assets: [
          ...sharedAssets,
          ...current.assets.filter((asset) => asset.storageScope === 'local'),
        ],
      }))
      setAppliedDateStart(startDate)
      setAppliedDateEnd(endDate)
      setNotice(`Marketplace availability refreshed for ${startDate} to ${endDate}. The separate current-day quantity remains visible on each listing.`)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Marketplace listings could not be refreshed.')
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="AssetLoop / Discovery"
        title="Marketplace"
        description="Find equipment and infrastructure that can be rented, purchased or put back into use. Compare real listing details before creating a structured requirement."
        action={
          <Link
            to="/app/smartmatch"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-colors hover:bg-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Find a match
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        }
      />

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Marketplace summary">
        <div className="surface-panel p-4 sm:p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Discoverable listings</p>
          <p className="mt-3 text-3xl font-semibold tracking-[-0.055em] tabular-nums text-foreground">{publicListings.length}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">Published shared inventory</p>
        </div>
        <div className="surface-panel p-4 sm:p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Available units</p>
          <p className="mt-3 text-3xl font-semibold tracking-[-0.055em] tabular-nums text-foreground">{availableUnits.toLocaleString()}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">Across discoverable listings</p>
        </div>
        <div className="surface-panel p-4 sm:p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Availability window</p>
          <div className="mt-3 flex items-baseline gap-3">
            <p className="text-3xl font-semibold tracking-[-0.055em] tabular-nums text-foreground">{availableNowCount}</p>
            <p className="text-xs text-muted-foreground">now</p>
            <p className="ml-auto text-lg font-semibold tabular-nums text-foreground">{upcomingCount}</p>
            <p className="text-xs text-muted-foreground">upcoming</p>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">{allocatedTodayCount} fully allocated today</p>
        </div>
      </section>

      {backendStatus === 'loading' ? (
        <div role="status" className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
          <span className="size-2 animate-pulse rounded-full bg-foreground/60" aria-hidden="true" />
          Loading shared marketplace inventory…
        </div>
      ) : backendStatus === 'error' ? (
        <Notice>
          The shared marketplace could not be reached. Any previously loaded shared listings remain visible; refresh after checking the connection.
        </Notice>
      ) : null}

      {notice ? <p role="status" className="rounded-lg border border-border bg-card px-4 py-3 text-xs leading-6 text-foreground">{notice}</p> : null}

      <section className="surface-panel space-y-5 p-4 sm:p-5" aria-label="Search and filter marketplace listings">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-muted-foreground" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-foreground">Refine your search</h2>
          </div>
          <button type="button" className={quietButtonClass} onClick={resetFilters} disabled={!hasFilters && sort === 'recent'}>
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Clear filters
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Field label="Search listings">
            <span className="relative block">
              <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" aria-hidden="true" />
              <input
                className={`${controlClass} pl-9`}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Asset, category or details"
                aria-label="Search listings"
              />
            </span>
          </Field>
          <Field label="Category">
            <select className={controlClass} value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {ASSET_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </Field>
          <Field label="Utilization path">
            <select className={controlClass} value={path} onChange={(event) => setPath(event.target.value as UtilizationPath | '')}>
              <option value="">All paths</option>
              <option value="RENT">Rent</option>
              <option value="SELL">Sell</option>
              <option value="REUSE">Reuse</option>
            </select>
          </Field>
          <Field label="Location">
            <input
              className={controlClass}
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="City or region"
              aria-label="Filter by location"
            />
          </Field>
        </div>

        <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
          <Field label="Availability from">
            <input className={controlClass} type="date" value={dateStart} min={today} onChange={(event) => setDateStart(event.target.value)} />
          </Field>
          <Field label="Availability through">
            <input className={controlClass} type="date" value={dateEnd} min={dateStart || today} onChange={(event) => setDateEnd(event.target.value)} />
          </Field>
        </div>
        <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <Field label="Availability">
              <select className={controlClass} value={availability} onChange={(event) => setAvailability(event.target.value as AvailabilityFilter)}>
                <option value="all">Now and upcoming</option>
                <option value="available">Available now</option>
                <option value="upcoming">Upcoming</option>
                <option value="allocated">Fully allocated today</option>
              </select>
            </Field>
            <Field label="Sort by">
              <select className={controlClass} value={sort} onChange={(event) => setSort(event.target.value as SortOrder)}>
                <option value="recent">Recently listed</option>
                <option value="name">Name: A to Z</option>
                <option value="quantity">Most available units</option>
              </select>
            </Field>
          </div>
          <button type="button" className={quietButtonClass} onClick={() => { void refreshMarketplace(dateStart, dateEnd) }} disabled={refreshing || !dateStart || !dateEnd || dateEnd < dateStart}>
            <RefreshCw className={`size-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            {refreshing ? 'Refreshing…' : 'Refresh listings'}
          </button>
        </div>
      </section>

      <section className="space-y-4" aria-labelledby="marketplace-results-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="editorial-eyebrow">The collection</p>
            <h2 id="marketplace-results-title" className="mt-1 text-xl font-semibold tracking-tight text-foreground">Available resources</h2>
            <p className="mt-1 text-xs text-muted-foreground" aria-live="polite">
              Showing {results.length} of {publicListings.length} listing{publicListings.length === 1 ? '' : 's'}
            </p>
          </div>
          <div role="group" className="inline-flex rounded-lg border border-border bg-secondary/40 p-1" aria-label="Listing layout">
            <button
              type="button"
              className={`flex size-9 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${view === 'grid' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => setView('grid')}
              aria-label="Grid view"
              aria-pressed={view === 'grid'}
            >
              <Grid2X2 className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`flex size-9 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${view === 'list' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => setView('list')}
              aria-label="List view"
              aria-pressed={view === 'list'}
            >
              <List className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {results.length === 0 ? (
          <Empty
            title={publicListings.length === 0 ? 'No published listings yet' : 'No listings match these filters'}
            detail={publicListings.length === 0
              ? 'Published shared listings will appear here when owners add assets to the marketplace.'
              : 'Try broadening your search or clearing one or more filters to see other available resources.'}
          />
        ) : (
          <div className={view === 'grid' ? 'grid gap-4 md:grid-cols-2 xl:grid-cols-3' : 'flex flex-col gap-3'}>
            {results.map((asset) => <ListingCard key={asset.id} asset={asset} today={today} view={view} />)}
          </div>
        )}
      </section>

      <p className="text-[10px] leading-5 text-muted-foreground">
        Marketplace discovery shows published shared listings only. Owner contact details are not exposed here. Availability shown is informational; the server re-checks inventory when a request is submitted.
      </p>
    </div>
  )
}
