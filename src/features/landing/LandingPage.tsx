import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Building2,
  Check,
  CircleDot,
  Clock3,
  Layers3,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  Wallet,
  Recycle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const utilizationPaths = [
  {
    number: '01',
    title: 'Rent',
    description: 'Put idle equipment to work while keeping ownership and creating recurring value.',
    detail: 'Flexible access',
    icon: Clock3,
  },
  {
    number: '02',
    title: 'Sell',
    description: 'Move permanently unused assets to businesses that can put them to immediate use.',
    detail: 'Recover capital',
    icon: Wallet,
  },
  {
    number: '03',
    title: 'Reuse',
    description: 'Extend the useful life of equipment by connecting surplus with a new purpose.',
    detail: 'Keep resources moving',
    icon: Recycle,
  },
]

const steps = [
  { number: '01', title: 'List your assets', description: 'Add equipment, quantities, location and how it can be utilized.' },
  { number: '02', title: 'Share a requirement', description: 'Describe what your business or event needs, and when you need it.' },
  { number: '03', title: 'Match with confidence', description: 'Compare relevant options by category, quantity, location and availability.' },
  { number: '04', title: 'Move work forward', description: 'Send a request, agree on the terms and coordinate directly.' },
]

const sampleAssets = [
  { name: 'Business laptops', meta: 'IT equipment · Bulk availability', quantity: '40 units', mode: 'RENT', tone: 'blue' },
  { name: 'Portable projectors', meta: 'Event equipment · Short term', quantity: '5 units', mode: 'RENT', tone: 'teal' },
  { name: 'Conference seating', meta: 'Event furniture · Surplus stock', quantity: '40 units', mode: 'REUSE', tone: 'slate' },
]

function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <span className={cn('flex size-9 items-center justify-center rounded-xl', light ? 'bg-white text-slate-950' : 'bg-slate-950 text-white')}>
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 8.5 12 4l8 4.5-8 4.5L4 8.5Z" />
        <path d="M4 12.5 12 17l8-4.5M4 16.5 12 21l8-4.5" />
      </svg>
    </span>
  )
}

export function LandingPage() {
  return (
    <main className="min-h-svh overflow-hidden bg-white text-slate-950">
      <header className="relative z-20 border-b border-slate-200/80 bg-white/90">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-3" aria-label="AssetLoop home">
            <BrandMark />
            <span className="text-[19px] font-semibold tracking-tight">assetloop<span className="text-blue-600">.</span></span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
            <a href="#how-it-works" className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-950">How it works</a>
            <a href="#utilization" className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-950">Utilization paths</a>
            <a href="#smartmatch" className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-950">SmartMatch</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/app" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 sm:inline-flex">Sign in</Link>
            <Link to="/app" className={buttonVariants({ size: 'lg', className: 'h-10 rounded-lg px-4' })}>
              Open workspace <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>
      </header>

      <section className="relative isolate">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_15%,rgba(37,99,235,0.09),transparent_36%),linear-gradient(to_bottom,#fff,#f8fafc)]" />
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:pb-28 lg:pt-28">
          <div className="max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50/80 px-3 py-1.5 text-xs font-semibold tracking-wide text-blue-700">
              <span className="size-1.5 rounded-full bg-blue-600" />
              BUSINESS ASSET UTILIZATION PLATFORM
            </div>
            <h1 className="max-w-[680px] text-[clamp(3rem,6.5vw,5.5rem)] leading-[0.99] font-semibold tracking-[-0.065em] text-slate-950">
              Make every asset <span className="text-blue-600">work harder.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
              A smarter way for businesses to rent, sell and redistribute underused equipment — connecting available resources with real-world demand.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to="/app" className={buttonVariants({ size: 'lg', className: 'h-12 rounded-lg px-5 text-sm' })}>
                Explore AssetLoop <ArrowRight className="size-4" />
              </Link>
              <a href="#how-it-works" className={buttonVariants({ variant: 'outline', size: 'lg', className: 'h-12 rounded-lg border-slate-300 bg-white px-5 text-sm' })}>
                See how it works
              </a>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-slate-200 pt-6 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-blue-600" /> Business-first workflows</span>
              <span className="inline-flex items-center gap-2"><Boxes className="size-4 text-blue-600" /> Bulk asset discovery</span>
              <span className="inline-flex items-center gap-2"><Recycle className="size-4 text-blue-600" /> Circular utilization</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[590px]">
            <div className="absolute -inset-5 -z-10 rounded-[2rem] bg-blue-100/60 blur-3xl" />
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_28px_80px_-36px_rgba(15,23,42,0.28)]">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <div className="flex items-center gap-3">
                  <BrandMark />
                  <div>
                    <p className="text-sm font-semibold tracking-tight">Requirement overview</p>
                    <p className="text-xs text-slate-500">Example event procurement</p>
                  </div>
                </div>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-emerald-700">MATCH READY</span>
              </div>
              <div className="p-5 sm:p-6">
                <div className="rounded-xl bg-slate-950 p-5 text-white">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-slate-400">REQUESTING</p>
                      <p className="mt-1 text-lg font-semibold tracking-tight">2-day technology event</p>
                      <p className="mt-1 text-xs text-slate-400">Illustrative requirement · Pune</p>
                    </div>
                    <span className="rounded-lg bg-white/10 p-2.5"><Building2 className="size-5 text-blue-300" /></span>
                  </div>
                  <div className="mt-6 grid grid-cols-3 gap-2 border-t border-white/10 pt-4">
                    <div><p className="text-2xl font-semibold tracking-tight">40</p><p className="mt-1 text-[11px] text-slate-400">Laptops</p></div>
                    <div><p className="text-2xl font-semibold tracking-tight">05</p><p className="mt-1 text-[11px] text-slate-400">Projectors</p></div>
                    <div><p className="text-2xl font-semibold tracking-tight">40</p><p className="mt-1 text-[11px] text-slate-400">Chairs</p></div>
                  </div>
                </div>

                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.16em] text-blue-700"><Sparkles className="size-3.5" /> SMARTMATCH</span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>

                <div className="space-y-3">
                  {sampleAssets.map((asset) => (
                    <div key={asset.name} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                      <div className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', asset.tone === 'blue' ? 'bg-blue-50 text-blue-700' : asset.tone === 'teal' ? 'bg-teal-50 text-teal-700' : 'bg-slate-100 text-slate-700')}>
                        {asset.tone === 'blue' ? <Boxes className="size-5" /> : asset.tone === 'teal' ? <Truck className="size-5" /> : <Layers3 className="size-5" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">{asset.name}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">{asset.meta}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold text-slate-800">{asset.quantity}</p>
                        <p className={cn('mt-1 text-[9px] font-bold tracking-wider', asset.mode === 'REUSE' ? 'text-teal-700' : 'text-blue-700')}>{asset.mode}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-center justify-between rounded-lg bg-blue-50 px-4 py-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-blue-900"><Check className="size-4" /> Relevant supply surfaced</div>
                  <span className="text-[11px] font-semibold text-blue-700">Illustrative preview</span>
                </div>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-400"><CircleDot className="size-3" /> A clearer path from idle capacity to useful work</div>
          </div>
        </div>
      </section>

      <section id="utilization" className="scroll-mt-20 border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.18em] text-blue-700">ONE ASSET. MORE POSSIBILITIES.</p>
            <h2 className="mt-4 text-3xl leading-tight font-semibold tracking-[-0.04em] text-slate-950 sm:text-4xl">Choose how your resources create value.</h2>
            <p className="mt-4 text-base leading-7 text-slate-600">Different assets have different futures. AssetLoop gives businesses a practical way to put each one to better use.</p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {utilizationPaths.map((path) => {
              const Icon = path.icon
              return (
                <article key={path.number} className="group rounded-2xl border border-slate-200 bg-white p-6 transition-all duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_16px_40px_-28px_rgba(37,99,235,0.35)] sm:p-7">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tabular-nums text-slate-400">{path.number}</span>
                    <span className="flex size-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition-colors group-hover:bg-blue-50 group-hover:text-blue-700"><Icon className="size-5" /></span>
                  </div>
                  <h3 className="mt-9 text-2xl font-semibold tracking-tight">{path.title}</h3>
                  <p className="mt-3 min-h-[76px] text-sm leading-6 text-slate-600">{path.description}</p>
                  <p className="mt-6 border-t border-slate-100 pt-4 text-xs font-semibold text-blue-700">{path.detail}</p>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-20 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:py-24">
          <div>
            <p className="text-xs font-bold tracking-[0.18em] text-blue-700">A CONNECTED WORKFLOW</p>
            <h2 className="mt-4 text-3xl leading-tight font-semibold tracking-[-0.04em] text-slate-950 sm:text-4xl">From available assets to approved requests.</h2>
            <p className="mt-5 text-base leading-7 text-slate-600">Bring supply and demand into one clear workflow. Spend less time searching across disconnected channels and more time putting resources to work.</p>
            <Link to="/app" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-800">Explore the workspace <ArrowRight className="size-4" /></Link>
          </div>
          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {steps.map((step) => (
              <div key={step.number} className="grid gap-3 py-6 sm:grid-cols-[56px_1fr] sm:gap-5">
                <span className="pt-1 text-xs font-semibold tabular-nums text-blue-700">{step.number}</span>
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-slate-950">{step.title}</h3>
                  <p className="mt-1.5 max-w-lg text-sm leading-6 text-slate-600">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="smartmatch" className="scroll-mt-20 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
          <div className="overflow-hidden rounded-2xl bg-slate-950 px-6 py-10 text-white sm:px-10 lg:px-14 lg:py-14">
            <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto]">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-blue-200"><Sparkles className="size-3.5" /> INTELLIGENT DISCOVERY</div>
                <h2 className="mt-5 text-3xl leading-tight font-semibold tracking-[-0.04em] sm:text-4xl">The right resource, for the right requirement.</h2>
                <p className="mt-4 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">SmartMatch helps surface relevant assets by evaluating practical constraints such as category, quantity, location, budget and availability.</p>
              </div>
              <Link to="/app/smartmatch" className={buttonVariants({ size: 'lg', className: 'h-11 rounded-lg bg-white px-5 text-slate-950 hover:bg-slate-100' })}>Explore SmartMatch <ArrowUpRight className="size-4" /></Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between">
          <Link to="/" className="flex items-center gap-3"><BrandMark /><span className="text-sm font-semibold tracking-tight">assetloop<span className="text-blue-600">.</span></span></Link>
          <p className="text-xs text-slate-500">Make every asset work harder.</p>
          <p className="text-xs text-slate-400">© {new Date().getFullYear()} AssetLoop. Built for smarter resource utilization.</p>
        </div>
      </footer>
    </main>
  )
}
