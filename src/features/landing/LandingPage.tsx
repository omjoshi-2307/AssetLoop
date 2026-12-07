import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Building2,
  Check,
  CircleDot,
  Clock3,
  Layers3,
  Menu,
  ShieldCheck,
  Sparkles,
  Wallet,
  Recycle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { AssetLoopBrand } from '@/components/brand/AssetLoopBrand'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'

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
  { name: 'Business laptops', meta: 'IT equipment · Bulk availability', quantity: '40 units', mode: 'RENT' },
  { name: 'Portable projectors', meta: 'Event equipment · Short term', quantity: '5 units', mode: 'RENT' },
  { name: 'Conference seating', meta: 'Event furniture · Surplus stock', quantity: '40 units', mode: 'REUSE' },
]

export function LandingPage() {
  return (
    <main className="min-h-svh overflow-hidden bg-[#e6e6e6] text-[#0d0d0d]">
      <header className="relative z-20 border-b border-[#2b2b2b]/[0.16] bg-[#e6e6e6]/95">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-3" aria-label="AssetLoop home">
            <AssetLoopBrand />
          </Link>

          <nav className="hidden items-center gap-7 lg:flex" aria-label="Main navigation">
            <a href="#how-it-works" className="text-xs font-semibold text-[#2b2b2b] transition-colors hover:text-[#0d0d0d]">How it works</a>
            <a href="#utilization" className="text-xs font-semibold text-[#2b2b2b] transition-colors hover:text-[#0d0d0d]">Utilization paths</a>
            <a href="#smartmatch" className="text-xs font-semibold text-[#2b2b2b] transition-colors hover:text-[#0d0d0d]">SmartMatch</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/app" className="hidden rounded-md px-3 py-2 text-xs font-semibold text-[#2b2b2b] transition-colors hover:bg-[#2b2b2b]/[0.08] hover:text-[#0d0d0d] sm:inline-flex">Sign in</Link>
            <Link to="/app" className={buttonVariants({ size: 'lg', className: 'h-10 rounded-md px-4 text-xs' })}>
              Open workspace <ArrowUpRight className="size-4" />
            </Link>
            <Sheet>
              <SheetTrigger render={<button type="button" aria-label="Open site navigation" className="inline-flex size-10 items-center justify-center rounded-md border border-[#2b2b2b]/20 text-[#0d0d0d] lg:hidden" />}>
                <Menu className="size-4" />
              </SheetTrigger>
              <SheetContent side="right" className="w-[min(88vw,340px)] border-l border-[#2b2b2b]/15 bg-[#e6e6e6] p-0 text-[#0d0d0d]">
                <SheetHeader className="border-b border-[#2b2b2b]/15 px-5 py-5">
                  <SheetTitle><AssetLoopBrand /></SheetTitle>
                  <SheetDescription className="text-[#2b2b2b]">Explore the AssetLoop platform</SheetDescription>
                </SheetHeader>
                <nav aria-label="Mobile main navigation" className="flex flex-col gap-1 p-4">
                  <a href="#how-it-works" className="rounded-md px-3 py-3 text-sm font-medium text-[#2b2b2b] hover:bg-[#2b2b2b]/10">How it works</a>
                  <a href="#utilization" className="rounded-md px-3 py-3 text-sm font-medium text-[#2b2b2b] hover:bg-[#2b2b2b]/10">Utilization paths</a>
                  <a href="#smartmatch" className="rounded-md px-3 py-3 text-sm font-medium text-[#2b2b2b] hover:bg-[#2b2b2b]/10">SmartMatch</a>
                  <Link to="/app" className="mt-2 rounded-md bg-[#0d0d0d] px-3 py-3 text-sm font-semibold text-[#e6e6e6]">Open workspace</Link>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <section className="relative isolate">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[#e6e6e6]" />
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:pb-28 lg:pt-28">
          <div className="max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#2b2b2b]/[0.16] bg-[#2b2b2b]/[0.08] px-3 py-1.5 text-xs font-semibold tracking-wide text-[#2b2b2b]">
              <span className="size-1.5 rounded-full bg-[#0d0d0d]" />
              BUSINESS ASSET UTILIZATION PLATFORM
            </div>
            <h1 className="max-w-[680px] text-[clamp(3rem,6.5vw,5.5rem)] leading-[0.99] font-semibold tracking-[-0.065em] text-[#0d0d0d]">
              Make every asset <span className="text-[#0d0d0d]">work harder.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-[#2b2b2b] sm:text-lg">
              A smarter way for businesses to rent, sell and redistribute underused equipment — connecting available resources with real-world demand.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to="/app" className={buttonVariants({ size: 'lg', className: 'h-12 rounded-lg px-5 text-sm' })}>
                Explore AssetLoop <ArrowRight className="size-4" />
              </Link>
              <a href="#how-it-works" className={buttonVariants({ variant: 'outline', size: 'lg', className: 'h-12 rounded-lg border-[#0d0d0d] bg-[#e6e6e6] px-5 text-sm' })}>
                See how it works
              </a>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[#2b2b2b]/[0.16] pt-6 text-xs font-medium text-[#2b2b2b]">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-[#0d0d0d]" /> Business-first workflows</span>
              <span className="inline-flex items-center gap-2"><Boxes className="size-4 text-[#0d0d0d]" /> Bulk asset discovery</span>
              <span className="inline-flex items-center gap-2"><Recycle className="size-4 text-[#0d0d0d]" /> Circular utilization</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[590px]">
            <div className="absolute -inset-5 -z-10 rounded-[2rem] bg-[#2b2b2b]/[0.08] blur-3xl" />
            <div className="overflow-hidden rounded-2xl border border-[#2b2b2b]/[0.16] bg-[#e6e6e6] shadow-[0_28px_80px_-36px_rgba(13,13,13,0.12)]">
              <div className="flex items-center justify-between border-b border-[#2b2b2b]/[0.16] px-5 py-4">
                <div className="flex items-center gap-3">
                  <AssetLoopBrand compact />
                  <div>
                    <p className="text-sm font-semibold tracking-tight">Requirement overview</p>
                    <p className="text-xs text-[#2b2b2b]">Example event procurement</p>
                  </div>
                </div>
                <span className="rounded-full border border-[#2b2b2b]/[0.16] bg-[#2b2b2b]/[0.08] px-2.5 py-1 text-[10px] font-semibold tracking-wide text-[#2b2b2b]">MATCH READY</span>
              </div>
              <div className="p-5 sm:p-6">
                <div className="rounded-xl bg-[#0d0d0d] p-5 text-[#e6e6e6]">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-[#e6e6e6]/80">REQUESTING</p>
                      <p className="mt-1 text-lg font-semibold tracking-tight">2-day technology event</p>
                      <p className="mt-1 text-xs text-[#e6e6e6]/80">Illustrative requirement · Pune</p>
                    </div>
                    <span className="rounded-lg bg-[#e6e6e6]/10 p-2.5"><Building2 className="size-5 text-[#e6e6e6]" /></span>
                  </div>
                  <div className="mt-6 grid grid-cols-3 gap-2 border-t border-[#e6e6e6]/20 pt-4">
                    <div><p className="text-2xl font-semibold tracking-tight">40</p><p className="mt-1 text-[11px] text-[#e6e6e6]/80">Laptops</p></div>
                    <div><p className="text-2xl font-semibold tracking-tight">05</p><p className="mt-1 text-[11px] text-[#e6e6e6]/80">Projectors</p></div>
                    <div><p className="text-2xl font-semibold tracking-tight">40</p><p className="mt-1 text-[11px] text-[#e6e6e6]/80">Chairs</p></div>
                  </div>
                </div>

                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-[#2b2b2b]/[0.08]" />
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.16em] text-[#2b2b2b]"><Sparkles className="size-3.5" /> SMARTMATCH</span>
                  <div className="h-px flex-1 bg-[#2b2b2b]/[0.08]" />
                </div>

                <div className="space-y-3">
                  {sampleAssets.map((asset) => (
                    <div key={asset.name} className="flex items-center gap-3 rounded-xl border border-[#2b2b2b]/[0.16] p-3">
                      <div className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', 'bg-[#2b2b2b]/[0.08] text-[#2b2b2b]')}>
                        {asset.mode === 'REUSE' ? <Layers3 className="size-5" /> : <Boxes className="size-5" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#0d0d0d]">{asset.name}</p>
                        <p className="mt-0.5 truncate text-xs text-[#2b2b2b]">{asset.meta}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold text-[#0d0d0d]">{asset.quantity}</p>
                        <p className={cn('mt-1 text-[9px] font-bold tracking-wider', 'text-[#2b2b2b]')}>{asset.mode}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-center justify-between rounded-lg bg-[#2b2b2b]/[0.08] px-4 py-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#0d0d0d]"><Check className="size-4" /> Relevant supply surfaced</div>
                  <span className="text-[11px] font-semibold text-[#2b2b2b]">Illustrative preview</span>
                </div>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-[#2b2b2b]"><CircleDot className="size-3" /> A clearer path from idle capacity to useful work</div>
          </div>
        </div>
      </section>

      <section id="utilization" className="scroll-mt-20 border-y border-[#2b2b2b]/[0.16] bg-[#e6e6e6]">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.18em] text-[#2b2b2b]">ONE ASSET. MORE POSSIBILITIES.</p>
            <h2 className="mt-4 text-3xl leading-tight font-semibold tracking-[-0.04em] text-[#0d0d0d] sm:text-4xl">Choose how your resources create value.</h2>
            <p className="mt-4 text-base leading-7 text-[#2b2b2b]">Different assets have different futures. AssetLoop gives businesses a practical way to put each one to better use.</p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {utilizationPaths.map((path) => {
              const Icon = path.icon
              return (
                <article key={path.number} className="group rounded-2xl border border-[#2b2b2b]/[0.16] bg-[#e6e6e6] p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[#0d0d0d] hover:shadow-[0_16px_40px_-28px_rgba(13,13,13,0.16)] sm:p-7">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tabular-nums text-[#2b2b2b]">{path.number}</span>
                    <span className="flex size-10 items-center justify-center rounded-xl bg-[#2b2b2b]/[0.08] text-[#2b2b2b] transition-colors group-hover:bg-[#2b2b2b]/[0.08] group-hover:text-[#2b2b2b]"><Icon className="size-5" /></span>
                  </div>
                  <h3 className="mt-9 text-2xl font-semibold tracking-tight">{path.title}</h3>
                  <p className="mt-3 min-h-[76px] text-sm leading-6 text-[#2b2b2b]">{path.description}</p>
                  <p className="mt-6 border-t border-[#2b2b2b]/[0.16] pt-4 text-xs font-semibold text-[#2b2b2b]">{path.detail}</p>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-20 bg-[#2b2b2b]/[0.08]">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:py-24">
          <div>
            <p className="text-xs font-bold tracking-[0.18em] text-[#2b2b2b]">A CONNECTED WORKFLOW</p>
            <h2 className="mt-4 text-3xl leading-tight font-semibold tracking-[-0.04em] text-[#0d0d0d] sm:text-4xl">From available assets to approved requests.</h2>
            <p className="mt-5 text-base leading-7 text-[#2b2b2b]">Bring supply and demand into one clear workflow. Spend less time searching across disconnected channels and more time putting resources to work.</p>
            <Link to="/app" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#2b2b2b] hover:text-[#2b2b2b]">Explore the workspace <ArrowRight className="size-4" /></Link>
          </div>
          <div className="divide-y divide-[#2b2b2b] border-y border-[#2b2b2b]/[0.16]">
            {steps.map((step) => (
              <div key={step.number} className="grid gap-3 py-6 sm:grid-cols-[56px_1fr] sm:gap-5">
                <span className="pt-1 text-xs font-semibold tabular-nums text-[#2b2b2b]">{step.number}</span>
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-[#0d0d0d]">{step.title}</h3>
                  <p className="mt-1.5 max-w-lg text-sm leading-6 text-[#2b2b2b]">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="smartmatch" className="scroll-mt-20 bg-[#e6e6e6]">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
          <div className="overflow-hidden rounded-2xl bg-[#0d0d0d] px-6 py-10 text-[#e6e6e6] sm:px-10 lg:px-14 lg:py-14">
            <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto]">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#e6e6e6]/15 bg-[#e6e6e6]/5 px-3 py-1.5 text-xs font-medium text-[#e6e6e6]"><Sparkles className="size-3.5" /> INTELLIGENT DISCOVERY</div>
                <h2 className="mt-5 text-3xl leading-tight font-semibold tracking-[-0.04em] sm:text-4xl">The right resource, for the right requirement.</h2>
                <p className="mt-4 max-w-xl text-sm leading-7 text-[#e6e6e6]/80 sm:text-base">SmartMatch helps surface relevant assets by evaluating practical constraints such as category, quantity, location, budget and availability.</p>
              </div>
              <Link to="/app/smartmatch" className={buttonVariants({ size: 'lg', className: 'h-11 rounded-lg bg-[#e6e6e6] px-5 text-[#0d0d0d] hover:bg-[#2b2b2b]/[0.08]' })}>Explore SmartMatch <ArrowUpRight className="size-4" /></Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#2b2b2b]/[0.16] bg-[#e6e6e6]">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:px-8 md:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <Link to="/" className="inline-flex"><AssetLoopBrand /></Link>
            <p className="mt-4 max-w-xs text-xs leading-6 text-[#2b2b2b]">A business-first ecosystem for putting underused equipment and infrastructure back to work.</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#2b2b2b]">Explore</p>
            <div className="mt-4 flex flex-col items-start gap-3 text-xs font-medium text-[#2b2b2b]">
              <a href="#how-it-works" className="hover:text-[#0d0d0d]">How it works</a>
              <a href="#utilization" className="hover:text-[#0d0d0d]">Utilization paths</a>
              <a href="#smartmatch" className="hover:text-[#0d0d0d]">SmartMatch</a>
            </div>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#2b2b2b]">Workspace</p>
            <div className="mt-4 flex flex-col items-start gap-3 text-xs font-medium text-[#2b2b2b]">
              <Link to="/app" className="hover:text-[#0d0d0d]">Open workspace</Link>
              <span>RENT · SELL · REUSE</span>
            </div>
          </div>
        </div>
        <div className="border-t border-[#2b2b2b]/[0.16]">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-4 text-[11px] text-[#2b2b2b] sm:px-8 md:flex-row md:items-center md:justify-between">
            <span>© {new Date().getFullYear()} AssetLoop. All rights reserved.</span>
            <span>Make every asset work harder.</span>
          </div>
        </div>
      </footer>
    </main>
  )
}
