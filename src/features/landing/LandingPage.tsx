import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Building2,
  Check,
  Clock3,
  Layers3,
  Menu,
  Recycle,
  Search,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { AssetLoopBrand } from '@/components/brand/AssetLoopBrand'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { fetchSharedAssets } from '@/features/workspace/api'
import type { AssetListing, UtilizationPath } from '@/features/workspace/domain'

type PathFilter = 'ALL' | UtilizationPath

const utilizationPaths = [
  {
    number: '01',
    title: 'Rent',
    path: 'RENT' as const,
    description: 'Unlock temporary access to equipment without taking on permanent ownership.',
    outcome: 'Keep assets earning',
    icon: Clock3,
  },
  {
    number: '02',
    title: 'Sell',
    path: 'SELL' as const,
    description: 'Recover value from surplus equipment and pass it to a business that needs it.',
    outcome: 'Recover capital',
    icon: Wallet,
  },
  {
    number: '03',
    title: 'Reuse',
    path: 'REUSE' as const,
    description: 'Give useful resources another chapter instead of leaving them idle.',
    outcome: 'Extend useful life',
    icon: Recycle,
  },
]

const workflow = [
  {
    number: '01',
    title: 'Make supply visible',
    description: 'Publish equipment, quantities, condition, location and the way it can be utilized.',
  },
  {
    number: '02',
    title: 'Describe the requirement',
    description: 'Bring every item, quantity, budget and date range into one structured request.',
  },
  {
    number: '03',
    title: 'Evaluate the fit',
    description: 'Compare matching listings against category, location, availability and other constraints.',
  },
]

const filters: { label: string; value: PathFilter }[] = [
  { label: 'All listings', value: 'ALL' },
  { label: 'Rent', value: 'RENT' },
  { label: 'Sell', value: 'SELL' },
  { label: 'Reuse', value: 'REUSE' },
]

function formatPrice(asset: AssetListing) {
  if (asset.price <= 0) return 'Price not listed'
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: asset.currency,
      maximumFractionDigits: 0,
    }).format(asset.price)
  } catch {
    return asset.currency + ' ' + asset.price.toLocaleString('en-IN')
  }
}

function ListingCard({ asset, index }: { asset: AssetListing; index: number }) {
  return (
    <article className="group flex h-full flex-col border border-border bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:border-foreground/40 hover:shadow-[0_18px_45px_-32px_rgba(25,26,24,0.35)] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="editorial-eyebrow">LISTING / {String(index + 1).padStart(2, '0')}</span>
        <span className="border border-border px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] text-muted-foreground">
          {asset.path}
        </span>
      </div>
      <div className="mt-7 flex size-12 items-center justify-center bg-secondary text-foreground">
        {asset.path === 'RENT' ? <Clock3 className="size-5" aria-hidden="true" /> : null}
        {asset.path === 'SELL' ? <Wallet className="size-5" aria-hidden="true" /> : null}
        {asset.path === 'REUSE' ? <Recycle className="size-5" aria-hidden="true" /> : null}
      </div>
      <h3 className="mt-5 line-clamp-2 text-lg font-semibold tracking-tight text-card-foreground">{asset.title}</h3>
      <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-muted-foreground">{asset.description}</p>
      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><Building2 className="size-3.5" aria-hidden="true" />{asset.category}</span>
        <span className="inline-flex items-center gap-1.5"><ArrowUpRight className="size-3.5" aria-hidden="true" />{asset.location}</span>
      </div>
      <div className="mt-auto flex items-end justify-between gap-3 pt-6">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Listed price</p>
          <p className="mt-1 text-sm font-semibold text-foreground">{formatPrice(asset)}</p>
          <p className="mt-1 text-[10px] text-muted-foreground">{asset.priceUnit === 'per_day' ? 'per unit / day' : asset.priceUnit === 'per_week' ? 'per unit / week' : asset.priceUnit === 'per_30_days' ? 'per unit / 30 days' : asset.priceUnit === 'per_booking' ? 'per unit / booking' : 'per unit'}</p>
        </div>
        <p className="text-right text-xs text-muted-foreground">
          <span className="block font-semibold text-foreground">{asset.availableQuantity}</span>
          available
        </p>
      </div>
    </article>
  )
}

export function LandingPage() {
  const [assets, setAssets] = useState<AssetListing[]>([])
  const [loadingAssets, setLoadingAssets] = useState(true)
  const [assetsError, setAssetsError] = useState('')
  const [activePath, setActivePath] = useState<PathFilter>('ALL')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let isCurrent = true

    fetchSharedAssets()
      .then((records) => {
        if (isCurrent) setAssets(records.filter((asset) => asset.storageScope === 'shared'))
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setAssetsError(error instanceof Error ? error.message : 'Marketplace listings are temporarily unavailable.')
        }
      })
      .finally(() => {
        if (isCurrent) setLoadingAssets(false)
      })

    return () => {
      isCurrent = false
    }
  }, [reloadKey])

  const today = new Date().toISOString().slice(0, 10)
  const availableAssets = useMemo(
    () => assets.filter((asset) => asset.availableQuantity > 0 && asset.availableTo >= today),
    [assets, today],
  )

  const visibleAssets = useMemo(() => {
    const matching = activePath === 'ALL'
      ? availableAssets
      : availableAssets.filter((asset) => asset.path === activePath)
    return matching.slice(0, 3)
  }, [activePath, availableAssets])

  const pathCounts = useMemo(() => ({
    ALL: availableAssets.length,
    RENT: availableAssets.filter((asset) => asset.path === 'RENT').length,
    SELL: availableAssets.filter((asset) => asset.path === 'SELL').length,
    REUSE: availableAssets.filter((asset) => asset.path === 'REUSE').length,
  }), [availableAssets])

  return (
    <main className="min-h-svh overflow-hidden bg-background text-foreground">
      <a href="#main-content" className="sr-only z-50 rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to main content
      </a>
      <header className="relative z-30 border-b border-border/80 bg-background/95">
        <div className="mx-auto flex min-h-[76px] max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <Link to="/" aria-label="AssetLoop home" className="shrink-0">
            <AssetLoopBrand />
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-8 lg:flex">
            <a href="#marketplace" className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">Marketplace</a>
            <a href="#utilization" className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">Utilization paths</a>
            <a href="#how-it-works" className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">How it works</a>
            <a href="#smartmatch" className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">SmartMatch</a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link to="/app/marketplace" className="hidden h-10 items-center gap-2 px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary sm:inline-flex">
              Browse marketplace <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
            <Link to="/app" className={buttonVariants({ size: 'lg', className: 'h-10 rounded-md px-4 text-xs' })}>
              Open workspace <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
            <Sheet>
              <SheetTrigger render={<button type="button" aria-label="Open site navigation" className="inline-flex size-10 items-center justify-center border border-border text-foreground transition-colors hover:bg-secondary lg:hidden" />}>
                <Menu className="size-4" aria-hidden="true" />
              </SheetTrigger>
              <SheetContent side="right" className="w-[min(88vw,360px)] border-l border-border bg-background p-0 text-foreground">
                <SheetHeader className="border-b border-border px-5 py-5 text-left">
                  <SheetTitle><AssetLoopBrand /></SheetTitle>
                  <SheetDescription className="text-muted-foreground">Explore the AssetLoop platform</SheetDescription>
                </SheetHeader>
                <nav aria-label="Mobile main navigation" className="flex flex-col gap-1 p-4">
                  {[
                    { label: 'Marketplace', href: '#marketplace' },
                    { label: 'Utilization paths', href: '#utilization' },
                    { label: 'How it works', href: '#how-it-works' },
                    { label: 'SmartMatch', href: '#smartmatch' },
                  ].map((item) => (
                    <SheetClose key={item.href} render={<a href={item.href} className="rounded-md px-3 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground" />}>
                      {item.label}
                    </SheetClose>
                  ))}
                  <SheetClose render={<Link to="/app" className="mt-2 rounded-md bg-primary px-3 py-3 text-sm font-semibold text-primary-foreground" />}>
                    Open workspace
                  </SheetClose>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <section id="main-content" tabIndex={-1} className="relative isolate border-b border-border">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -right-32 top-0 size-[34rem] rounded-full border border-border/70" />
          <div className="absolute -right-16 top-16 size-[25rem] rounded-full border border-border/60" />
          <div className="absolute right-12 top-32 size-[16rem] rounded-full border border-border/50" />
        </div>
        <div className="mx-auto grid max-w-[1440px] items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pb-24 sm:pt-20 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:px-12 lg:pb-28 lg:pt-28">
          <div className="max-w-3xl">
            <p className="editorial-eyebrow flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-[var(--forest)]" />
              BUSINESS ASSET UTILIZATION
            </p>
            <h1 className="editorial-display mt-7 max-w-[850px] text-[clamp(3.5rem,8.4vw,7.8rem)] leading-[0.91] text-foreground">
              Make room for <span className="italic text-[var(--forest)]">what&apos;s next.</span>
            </h1>
            <p className="mt-8 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">
              Put underused business equipment back to work. Rent what you need, sell what you no longer use, and keep useful resources moving.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to="/app/marketplace" className={buttonVariants({ size: 'lg', className: 'h-12 rounded-md px-5 text-sm' })}>
                Explore marketplace <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
              <Link to="/app/assets" className={buttonVariants({ variant: 'outline', size: 'lg', className: 'h-12 rounded-md border-border bg-transparent px-5 text-sm hover:bg-secondary' })}>
                List an asset <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-12 flex flex-wrap gap-x-7 gap-y-3 border-t border-border pt-6 text-xs font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-[var(--forest)]" aria-hidden="true" /> Structured listings</span>
              <span className="inline-flex items-center gap-2"><Layers3 className="size-4 text-[var(--forest)]" aria-hidden="true" /> Multi-item requirements</span>
              <span className="inline-flex items-center gap-2"><Recycle className="size-4 text-[var(--forest)]" aria-hidden="true" /> Circular utilization</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[590px] lg:pl-5">
            <div className="relative overflow-hidden bg-[var(--ink)] p-6 text-[var(--paper)] shadow-[0_32px_80px_-38px_rgba(25,26,24,0.55)] sm:p-9">
              <div aria-hidden="true" className="absolute -right-20 -top-24 size-72 rounded-full border border-white/15" />
              <div aria-hidden="true" className="absolute -right-5 -top-9 size-52 rounded-full border border-white/15" />
              <div className="relative flex items-center justify-between gap-4 border-b border-white/20 pb-6">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55">The asset lifecycle</p>
                  <p className="mt-2 text-lg font-medium tracking-tight">Value doesn&apos;t have to sit still.</p>
                </div>
                <span className="flex size-10 items-center justify-center border border-white/25"><ArrowUpRight className="size-5" aria-hidden="true" /></span>
              </div>

              <div className="relative mt-8 space-y-3">
                <div className="flex items-center gap-4 border border-white/20 bg-white/[0.04] p-4 transition-transform duration-300 hover:translate-x-1">
                  <span className="flex size-11 shrink-0 items-center justify-center bg-white text-[var(--ink)]"><Building2 className="size-5" aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">Surplus resources</p>
                    <p className="mt-1 text-xs text-white/55">Equipment, tools and infrastructure</p>
                  </div>
                  <span className="text-xs text-white/75">01</span>
                </div>
                <div className="flex justify-center"><ArrowDownRight className="size-5 text-white/55" aria-hidden="true" /></div>
                <div className="grid grid-cols-3 gap-2">
                  {utilizationPaths.map((path) => {
                    const Icon = path.icon
                    return (
                      <div key={path.path} className="border border-white/20 px-2 py-4 text-center transition-colors duration-300 hover:bg-white/10 sm:px-3">
                        <Icon className="mx-auto size-5 text-[var(--paper)]" aria-hidden="true" />
                        <p className="mt-3 text-[10px] font-semibold tracking-[0.14em]">{path.path}</p>
                      </div>
                    )
                  })}
                </div>
                <div className="flex justify-center"><ArrowDownRight className="size-5 text-white/55" aria-hidden="true" /></div>
                <div className="flex items-center gap-4 border border-white/20 bg-white/[0.04] p-4">
                  <span className="flex size-11 shrink-0 items-center justify-center bg-[var(--forest)] text-white"><Boxes className="size-5" aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">Resources in use</p>
                    <p className="mt-1 text-xs text-white/55">Connected to a real requirement</p>
                  </div>
                  <Check className="size-4 text-white/70" aria-hidden="true" />
                </div>
              </div>
              <div className="relative mt-7 flex items-center justify-between border-t border-white/20 pt-5 text-[10px] uppercase tracking-[0.16em] text-white/50">
                <span>Rent / Sell / Reuse</span>
                <span>One connected ecosystem</span>
              </div>
            </div>
            <p className="mt-4 text-center text-[11px] text-muted-foreground">A clearer route from idle capacity to useful work.</p>
          </div>
        </div>
      </section>

      <section id="utilization" className="scroll-mt-20 border-b border-border bg-[var(--paper-raised)]">
        <div className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
            <div>
              <p className="editorial-eyebrow">THREE WAYS TO KEEP VALUE MOVING</p>
              <h2 className="editorial-display mt-5 max-w-xl text-4xl leading-[1.02] sm:text-5xl">One resource. <span className="italic text-[var(--forest)]">More possibilities.</span></h2>
            </div>
            <p className="max-w-xl text-sm leading-7 text-muted-foreground lg:justify-self-end">
              Not every asset needs the same next step. Choose a path that fits the resource, the owner and the requirement.
            </p>
          </div>
          <div className="mt-12 grid border-y border-border md:grid-cols-3 md:divide-x md:divide-border">
            {utilizationPaths.map((path) => {
              const Icon = path.icon
              return (
                <article key={path.path} className="group border-b border-border py-7 md:border-b-0 md:px-7 md:py-9 first:md:pl-0 last:md:pr-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium tabular-nums text-muted-foreground">{path.number}</span>
                    <Icon className="size-5 text-[var(--forest)] transition-transform duration-300 group-hover:-translate-y-1" aria-hidden="true" />
                  </div>
                  <h3 className="editorial-display mt-9 text-3xl">{path.title}</h3>
                  <p className="mt-3 min-h-14 max-w-sm text-sm leading-6 text-muted-foreground">{path.description}</p>
                  <p className="mt-7 flex items-center gap-2 border-t border-border pt-4 text-xs font-semibold text-foreground">
                    {path.outcome}<ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </p>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section id="marketplace" className="scroll-mt-16 border-b border-border">
        <div className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="editorial-eyebrow">THE MARKETPLACE</p>
              <h2 className="editorial-display mt-5 text-4xl leading-[1.02] sm:text-5xl">See what&apos;s <span className="italic text-[var(--forest)]">in circulation.</span></h2>
              <p className="mt-4 max-w-xl text-sm leading-7 text-muted-foreground">
                Explore published resources shared through AssetLoop. Listings below are loaded from the marketplace, not sample inventory.
              </p>
            </div>
            <Link to="/app/marketplace" className="inline-flex items-center gap-2 self-start border-b border-foreground pb-2 text-xs font-semibold transition-colors hover:text-[var(--forest)] lg:self-auto">
              View all listings <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-9 flex flex-wrap gap-2" aria-label="Filter marketplace preview by utilization path">
            {filters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                aria-pressed={activePath === filter.value}
                onClick={() => setActivePath(filter.value)}
                className={activePath === filter.value
                  ? 'inline-flex min-h-10 items-center gap-2 bg-primary px-4 text-xs font-semibold text-primary-foreground'
                  : 'inline-flex min-h-10 items-center gap-2 border border-border px-4 text-xs font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground'}
              >
                {filter.label}
                <span className={activePath === filter.value ? 'text-primary-foreground/65' : 'text-muted-foreground/70'}>
                  {loadingAssets ? '—' : pathCounts[filter.value]}
                </span>
              </button>
            ))}
          </div>

          {loadingAssets ? (
            <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Loading marketplace listings" aria-busy="true">
              {[0, 1, 2].map((item) => (
                <div key={item} className="min-h-72 animate-pulse border border-border bg-card p-6">
                  <div className="h-3 w-24 bg-secondary" />
                  <div className="mt-9 size-12 bg-secondary" />
                  <div className="mt-6 h-5 w-2/3 bg-secondary" />
                  <div className="mt-3 h-3 w-full bg-secondary" />
                  <div className="mt-2 h-3 w-4/5 bg-secondary" />
                </div>
              ))}
            </div>
          ) : assetsError ? (
            <div className="mt-7 border border-border bg-card px-6 py-10 text-center" role="alert">
              <p className="text-sm font-semibold">Marketplace preview unavailable</p>
              <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-muted-foreground">{assetsError}</p>
              <button type="button" onClick={() => {
                setLoadingAssets(true)
                setAssetsError('')
                setReloadKey((value) => value + 1)
              }} className="mt-5 inline-flex h-10 items-center gap-2 border border-border px-4 text-xs font-semibold hover:bg-secondary">
                Try again <ArrowRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : visibleAssets.length ? (
            <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {visibleAssets.map((asset, index) => <ListingCard key={asset.id} asset={asset} index={index} />)}
            </div>
          ) : (
            <div className="mt-7 border border-dashed border-border px-6 py-12 text-center">
              <Search className="mx-auto size-5 text-muted-foreground" aria-hidden="true" />
              <p className="mt-4 text-sm font-semibold">No published listings in this view yet</p>
              <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-muted-foreground">
                {activePath === 'ALL'
                  ? 'When businesses publish assets, they will appear here automatically.'
                  : 'Try another utilization path or browse the full marketplace.'}
              </p>
              {activePath !== 'ALL' ? (
                <button type="button" onClick={() => setActivePath('ALL')} className="mt-5 text-xs font-semibold underline underline-offset-4">Show all listings</button>
              ) : null}
            </div>
          )}
          <p className="mt-5 text-[10px] leading-5 text-muted-foreground">Availability and listing details can change. A request is not a confirmed booking; rental allocations require owner approval.</p>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-16 bg-[var(--paper-raised)]">
        <div className="mx-auto grid max-w-[1440px] gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-24 lg:px-12 lg:py-28">
          <div className="max-w-lg">
            <p className="editorial-eyebrow">A PRACTICAL WORKFLOW</p>
            <h2 className="editorial-display mt-5 text-4xl leading-[1.02] sm:text-5xl">From available supply to <span className="italic text-[var(--forest)]">clear decisions.</span></h2>
            <p className="mt-5 text-sm leading-7 text-muted-foreground">
              AssetLoop brings listings and structured requirements into one place, so teams can evaluate options with the information that matters.
            </p>
            <Link to="/app" className="mt-8 inline-flex items-center gap-2 text-xs font-semibold text-foreground transition-colors hover:text-[var(--forest)]">
              Explore the workspace <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="border-y border-border">
            {workflow.map((step) => (
              <article key={step.number} className="grid gap-3 border-b border-border py-7 last:border-b-0 sm:grid-cols-[64px_1fr] sm:gap-6 sm:py-8">
                <span className="editorial-eyebrow pt-1">{step.number}</span>
                <div>
                  <h3 className="text-base font-semibold tracking-tight">{step.title}</h3>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">{step.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="smartmatch" className="scroll-mt-16 px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
        <div className="mx-auto max-w-[1440px] overflow-hidden bg-[var(--ink)] text-[var(--paper)]">
          <div className="grid gap-10 px-6 py-10 sm:px-10 sm:py-14 lg:grid-cols-[1fr_auto] lg:items-center lg:px-16 lg:py-16">
            <div className="max-w-2xl">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55">STRUCTURED DISCOVERY</p>
              <h2 className="editorial-display mt-5 text-4xl leading-[1.02] text-[var(--paper)] sm:text-5xl">A requirement is more than a search term.</h2>
              <p className="mt-5 max-w-xl text-sm leading-7 text-white/65">
                SmartMatch evaluates each required item against published listings using category, utilization path, quantity, location, budget, condition and date availability.
              </p>
            </div>
            <Link to="/app/smartmatch" className="inline-flex h-12 items-center justify-center gap-2 self-start bg-[var(--paper)] px-5 text-xs font-semibold text-[var(--ink)] transition-transform hover:-translate-y-0.5 lg:self-center">
              Build a requirement <Sparkles className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-[var(--paper-raised)]">
        <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr] lg:px-12 lg:py-16">
          <div>
            <Link to="/" className="inline-flex"><AssetLoopBrand /></Link>
            <p className="mt-5 max-w-xs text-xs leading-6 text-muted-foreground">
              A business-first ecosystem for putting underused equipment and infrastructure back to work.
            </p>
          </div>
          <div>
            <p className="editorial-eyebrow">Explore</p>
            <div className="mt-5 flex flex-col items-start gap-3 text-xs font-medium text-muted-foreground">
              <a href="#marketplace" className="transition-colors hover:text-foreground">Marketplace</a>
              <a href="#utilization" className="transition-colors hover:text-foreground">Utilization paths</a>
              <a href="#how-it-works" className="transition-colors hover:text-foreground">How it works</a>
              <a href="#smartmatch" className="transition-colors hover:text-foreground">SmartMatch</a>
            </div>
          </div>
          <div>
            <p className="editorial-eyebrow">Workspace</p>
            <div className="mt-5 flex flex-col items-start gap-3 text-xs font-medium text-muted-foreground">
              <Link to="/app" className="transition-colors hover:text-foreground">Open workspace</Link>
              <Link to="/app/assets" className="transition-colors hover:text-foreground">List an asset</Link>
              <Link to="/app/marketplace" className="transition-colors hover:text-foreground">Browse listings</Link>
            </div>
          </div>
        </div>
        <div className="border-t border-border">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-5 py-5 text-[10px] text-muted-foreground sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
            <span>© {new Date().getFullYear()} AssetLoop. All rights reserved.</span>
            <span>Make room for what&apos;s next.</span>
          </div>
        </div>
      </footer>
    </main>
  )
}
