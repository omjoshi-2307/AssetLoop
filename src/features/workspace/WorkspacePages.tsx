import type { ElementType, ReactNode } from 'react'
import {
  Activity,
  ArrowDownUp,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  CircleHelp,
  Clock3,
  Download,
  Filter,
  Inbox,
  Layers3,
  MapPin,
  Package,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Users,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'

const ink = '#0d0d0d'
const charcoal = '#2b2b2b'

function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-5 border-b border-[#2b2b2b]/20 pb-7 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#2b2b2b]">{eyebrow}</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[#0d0d0d] sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-[#2b2b2b]">{description}</p>
      </div>
      {action ? <div className="flex shrink-0 flex-wrap gap-2">{action}</div> : null}
    </div>
  )
}

function SectionHeading({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-base font-semibold tracking-tight text-[#0d0d0d]">{title}</h2>
        {description ? <p className="mt-1 text-xs leading-5 text-[#2b2b2b]">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}

function ActionLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link to={to} className="inline-flex h-10 items-center gap-2 rounded-md bg-[#0d0d0d] px-4 text-xs font-semibold text-[#e6e6e6] transition-colors hover:bg-[#2b2b2b]">
      {children}<ArrowUpRight className="size-3.5" aria-hidden="true" />
    </Link>
  )
}

function QuietLink({ to, children }: { to: string; children: React.ReactNode }) {
  return <Link to={to} className="inline-flex h-9 items-center gap-2 border border-[#2b2b2b]/25 px-3 text-xs font-semibold text-[#0d0d0d] hover:bg-[#2b2b2b]/[0.06]">{children}</Link>
}

function ModuleNotice({ title = 'Live workspace data is not connected', description }: { title?: string; description: string }) {
  return (
    <div className="flex gap-3 border border-[#2b2b2b]/20 bg-[#2b2b2b]/[0.035] p-4 sm:p-5">
      <span className="flex size-9 shrink-0 items-center justify-center border border-[#2b2b2b]/20 bg-[#e6e6e6]">
        <CircleHelp className="size-4 text-[#2b2b2b]" aria-hidden="true" />
      </span>
      <div>
        <p className="text-sm font-semibold text-[#0d0d0d]">{title}</p>
        <p className="mt-1 text-xs leading-6 text-[#2b2b2b]">{description}</p>
      </div>
    </div>
  )
}

function EmptyState({
  icon: Icon,
  title,
  description,
  footnote,
}: {
  icon: ElementType
  title: string
  description: string
  footnote?: string
}) {
  return (
    <div className="flex min-h-[270px] flex-col items-center justify-center border-y border-dashed border-[#2b2b2b]/25 px-5 py-12 text-center">
      <span className="flex size-12 items-center justify-center border border-[#2b2b2b]/20 text-[#0d0d0d]">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <h3 className="mt-5 text-lg font-semibold tracking-tight text-[#0d0d0d]">{title}</h3>
      <p className="mt-2 max-w-md text-xs leading-6 text-[#2b2b2b]">{description}</p>
      {footnote ? <p className="mt-4 text-[10px] font-medium uppercase tracking-[0.14em] text-[#2b2b2b]">{footnote}</p> : null}
    </div>
  )
}

function FilterField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#2b2b2b]">
      {label}
      {children}
    </label>
  )
}

const fieldClass = 'h-10 w-full min-w-0 border border-[#2b2b2b]/25 bg-transparent px-3 text-xs font-normal normal-case tracking-normal text-[#0d0d0d] outline-none placeholder:text-[#2b2b2b]/65 focus:border-[#0d0d0d]'

export function MarketplacePage() {
  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="AssetLoop / Operations"
        title="Marketplace"
        description="Discover business equipment and infrastructure offered for rent, sale or reuse. Search and narrow the catalogue around your operational requirement."
        action={<ActionLink to="/app/smartmatch"><Sparkles className="size-4" /> Find a match</ActionLink>}
      />
      <ModuleNotice description="Marketplace inventory will appear when verified asset listings are available from the live service. Filters below show the intended discovery controls; no sample listings are displayed." />
      <section className="space-y-4">
        <SectionHeading title="Discover available resources" description="Refine a search by what you need and how you plan to use it." />
        <div className="grid gap-3 border border-[#2b2b2b]/20 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <FilterField label="Search assets">
            <span className="relative"><Search className="absolute left-3 top-3 size-3.5 text-[#2b2b2b]" /><input className={fieldClass + ' pl-9'} placeholder="Search equipment" disabled /></span>
          </FilterField>
          <FilterField label="Category">
            <select className={fieldClass} defaultValue="" disabled><option value="">All categories</option><option>Computing</option><option>Event equipment</option><option>Office infrastructure</option></select>
          </FilterField>
          <FilterField label="Utilization path">
            <select className={fieldClass} defaultValue="" disabled><option value="">Rent, sell or reuse</option><option>Rent</option><option>Sell</option><option>Reuse</option></select>
          </FilterField>
          <FilterField label="Location">
            <span className="relative"><MapPin className="absolute left-3 top-3 size-3.5 text-[#2b2b2b]" /><input className={fieldClass + ' pl-9'} placeholder="City or region" disabled /></span>
          </FilterField>
          <div className="flex items-center justify-between gap-3 pt-1 sm:col-span-2 lg:col-span-4">
            <p className="text-[11px] text-[#2b2b2b]">Search controls will activate with live marketplace data.</p>
            <button type="button" disabled className="inline-flex h-9 items-center gap-2 border border-[#2b2b2b]/20 px-3 text-xs font-semibold text-[#2b2b2b]/60"><Filter className="size-3.5" /> Apply filters</button>
          </div>
        </div>
      </section>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-base font-semibold text-[#0d0d0d]">Marketplace results</h2><p className="mt-1 text-xs text-[#2b2b2b]">Listings from participating businesses</p></div>
          <span className="text-xs text-[#2b2b2b]">No live results yet</span>
        </div>
        <EmptyState icon={Package} title="No listings to show yet" description="When businesses publish assets, eligible listings will appear here with availability, quantity, location and utilization terms." footnote="Live listings only · No placeholder inventory" />
      </section>
    </div>
  )
}

export function AssetsPage() {
  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="AssetLoop / Operations"
        title="My assets"
        description="Keep your organization’s equipment inventory organized. Manage asset details, quantities, condition and the ways each resource can be utilized."
        action={<button type="button" disabled className="inline-flex h-10 items-center gap-2 rounded-md bg-[#2b2b2b]/20 px-4 text-xs font-semibold text-[#2b2b2b]/65"><Plus className="size-4" /> Add asset</button>}
      />
      <ModuleNotice description="Asset creation and inventory updates are not enabled until organization authentication, database policies and asset-management services are connected. The page is ready for those workflows, but it will not create local-only records." />
      <section className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: Package, label: 'Inventory', detail: 'Asset records and ownership details' },
          { icon: Layers3, label: 'Listings', detail: 'RENT, SELL and REUSE availability' },
          { icon: Activity, label: 'Movements', detail: 'Quantity changes and asset history' },
        ].map((item) => {
          const Icon = item.icon
          return <div key={item.label} className="border border-[#2b2b2b]/20 p-4"><Icon className="size-4 text-[#2b2b2b]" /><p className="mt-4 text-sm font-semibold text-[#0d0d0d]">{item.label}</p><p className="mt-1 text-xs text-[#2b2b2b]">{item.detail}</p></div>
        })}
      </section>
      <section className="space-y-4">
        <SectionHeading title="Asset inventory" description="Your organization’s registered assets and current listing status." action={<button type="button" disabled className="inline-flex h-9 items-center gap-2 border border-[#2b2b2b]/20 px-3 text-xs font-semibold text-[#2b2b2b]/60"><Download className="size-3.5" /> Export</button>} />
        <div className="hidden grid-cols-[1.5fr_1fr_0.8fr_0.8fr] border-y border-[#2b2b2b]/20 px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#2b2b2b] md:grid"><span>Asset</span><span>Category</span><span>Quantity</span><span>Listing</span></div>
        <EmptyState icon={Package} title="Your inventory is waiting to be connected" description="Once your organization is set up, registered assets and their listing states will be organized in this view." footnote="No assets have been loaded" />
      </section>
    </div>
  )
}

export function BookingsPage() {
  return (
    <div className="space-y-8">
      <PageHeading eyebrow="AssetLoop / Operations" title="Bookings" description="Follow rental reservations from approval through handover, active use and return. Keep dates, quantities and booking terms visible to the people responsible." action={<QuietLink to="/app/requests">View requests <ArrowRight className="size-3.5" /></QuietLink>} />
      <ModuleNotice description="Booking records and lifecycle actions will be enabled after request approval and booking services are connected. No sample reservations or invented dates are shown." />
      <section className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Upcoming', detail: 'Approved rentals scheduled to begin', icon: CalendarDays },
          { label: 'In progress', detail: 'Assets currently in use', icon: Clock3 },
          { label: 'Returns', detail: 'Handover and return coordination', icon: ArrowDownUp },
        ].map((item) => {
          const Icon = item.icon
          return <div key={item.label} className="flex items-start gap-3 border border-[#2b2b2b]/20 p-4"><Icon className="mt-0.5 size-4 text-[#2b2b2b]" /><div><p className="text-sm font-semibold text-[#0d0d0d]">{item.label}</p><p className="mt-1 text-xs leading-5 text-[#2b2b2b]">{item.detail}</p></div></div>
        })}
      </section>
      <section className="space-y-4">
        <SectionHeading title="Booking schedule" description="A chronological view of confirmed rental activity." />
        <div className="flex flex-wrap gap-2 border-y border-[#2b2b2b]/20 py-3">
          {['All bookings', 'Upcoming', 'In progress', 'Completed'].map((label, index) => <span key={label} className={'px-3 py-1.5 text-xs font-medium ' + (index === 0 ? 'bg-[#0d0d0d] text-[#e6e6e6]' : 'border border-[#2b2b2b]/20 text-[#2b2b2b]')}>{label}</span>)}
        </div>
        <EmptyState icon={CalendarDays} title="No bookings yet" description="Approved rental requests will become bookings and appear here with the agreed dates, quantities, handover details and return status." footnote="Confirmed bookings only" />
      </section>
    </div>
  )
}

export function RequestsPage() {
  return (
    <div className="space-y-8">
      <PageHeading eyebrow="AssetLoop / Operations" title="Requests" description="Manage the demand side of AssetLoop. Review incoming enquiries from other businesses and track the requirements your organization has submitted." action={<QuietLink to="/app/smartmatch"><Sparkles className="size-3.5" /> Match a requirement</QuietLink>} />
      <ModuleNotice description="Request submission, owner decisions and status changes require the live request service. The inbox will remain empty until real requests are received." />
      <section className="space-y-4">
        <SectionHeading title="Request inbox" description="Separate requests received by your organization from requests you have sent." />
        <div className="flex flex-wrap gap-2 border-b border-[#2b2b2b]/20 pb-3">
          <span className="bg-[#0d0d0d] px-3 py-2 text-xs font-semibold text-[#e6e6e6]">Received</span>
          <span className="border border-[#2b2b2b]/20 px-3 py-2 text-xs font-semibold text-[#2b2b2b]">Sent</span>
          <span className="border border-[#2b2b2b]/20 px-3 py-2 text-xs font-semibold text-[#2b2b2b]">Archived</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <div className="relative"><Search className="absolute left-3 top-3 size-3.5 text-[#2b2b2b]" /><input disabled className={fieldClass + ' pl-9'} placeholder="Search requests by asset or organization" /></div>
          <button type="button" disabled className="inline-flex h-10 items-center justify-center gap-2 border border-[#2b2b2b]/20 px-3 text-xs font-semibold text-[#2b2b2b]/60"><SlidersHorizontal className="size-3.5" /> Filters</button>
        </div>
        <EmptyState icon={Inbox} title="Your request inbox is clear" description="New rental, purchase and reuse requests will be listed here. You’ll be able to review terms, respond and follow each request’s progress." footnote="No received or sent requests" />
      </section>
    </div>
  )
}

export function SmartMatchPage() {
  return (
    <div className="space-y-8">
      <PageHeading eyebrow="AssetLoop / Intelligence" title="SmartMatch" description="Translate a business or event requirement into a structured search across relevant asset supply. Matching is designed around practical constraints, not just keyword similarity." />
      <ModuleNotice description="The matching engine is not connected to live asset listings yet. This page presents the requirement criteria and matching logic without generating simulated matches." />
      <section className="grid gap-8 lg:grid-cols-[1fr_0.85fr]">
        <div className="space-y-5 border border-[#2b2b2b]/20 p-5 sm:p-7">
          <div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2b2b2b]">01 / Requirement</p><h2 className="mt-2 text-xl font-semibold tracking-tight text-[#0d0d0d]">What does your organization need?</h2><p className="mt-2 text-xs leading-6 text-[#2b2b2b]">Define the essentials used to evaluate potential supply.</p></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FilterField label="Asset category"><select disabled className={fieldClass} defaultValue=""><option value="">Choose a category</option><option>Computing equipment</option><option>Event infrastructure</option><option>Office equipment</option></select></FilterField>
            <FilterField label="Utilization path"><select disabled className={fieldClass} defaultValue=""><option value="">Rent, buy or reuse</option><option>Rent</option><option>Buy</option><option>Reuse</option></select></FilterField>
            <FilterField label="Quantity required"><input disabled className={fieldClass} type="number" min="1" placeholder="Enter quantity" /></FilterField>
            <FilterField label="Delivery location"><input disabled className={fieldClass} placeholder="City or postal code" /></FilterField>
            <FilterField label="Budget ceiling"><input disabled className={fieldClass} placeholder="Amount and currency" /></FilterField>
            <FilterField label="Required dates"><input disabled className={fieldClass} placeholder="Start date — end date" /></FilterField>
          </div>
          <button type="button" disabled className="inline-flex h-11 w-full items-center justify-center gap-2 bg-[#2b2b2b]/20 px-4 text-xs font-semibold text-[#2b2b2b]/60"><Sparkles className="size-4" /> Matching will be available when supply is connected</button>
        </div>
        <div className="space-y-5">
          <div className="border border-[#2b2b2b]/20 p-5 sm:p-7">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2b2b2b]">02 / Evaluation logic</p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#0d0d0d]">How a match is assessed</h2>
            <div className="mt-6 space-y-4">
              {[
                { icon: Tag, title: 'Category compatibility', detail: 'Does the listed asset satisfy the requested type?' },
                { icon: Layers3, title: 'Quantity coverage', detail: 'Can available inventory satisfy the required quantity?' },
                { icon: MapPin, title: 'Location fit', detail: 'Is the asset within the acceptable service area?' },
                { icon: Wallet, title: 'Budget compatibility', detail: 'Does the listing use the same currency and fit the budget?' },
                { icon: CalendarDays, title: 'Date availability', detail: 'Is the requested period free from conflicting bookings?' },
              ].map((item) => {
                const Icon = item.icon
                return <div key={item.title} className="flex gap-3"><span className="flex size-8 shrink-0 items-center justify-center border border-[#2b2b2b]/20"><Icon className="size-3.5 text-[#2b2b2b]" /></span><div><p className="text-xs font-semibold text-[#0d0d0d]">{item.title}</p><p className="mt-1 text-[11px] leading-5 text-[#2b2b2b]">{item.detail}</p></div></div>
              })}
            </div>
          </div>
          <div className="bg-[#0d0d0d] p-5 text-[#e6e6e6] sm:p-6"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#e6e6e6]/70">03 / Results</p><p className="mt-3 text-lg font-semibold">Relevant supply, clearly explained.</p><p className="mt-2 text-xs leading-6 text-[#e6e6e6]/75">When connected, results will explain which constraints are satisfied and where a requirement needs adjustment.</p></div>
        </div>
      </section>
    </div>
  )
}

export function AnalyticsPage() {
  return (
    <div className="space-y-8">
      <PageHeading eyebrow="AssetLoop / Intelligence" title="Analytics" description="Understand how effectively your organization uses its assets. Utilization, rental activity, sales and reuse insights will be calculated from verified operational records." action={<button type="button" disabled className="inline-flex h-10 items-center gap-2 border border-[#2b2b2b]/20 px-4 text-xs font-semibold text-[#2b2b2b]/60"><Download className="size-3.5" /> Export report</button>} />
      <ModuleNotice description="Analytics are intentionally blank until real asset, listing, request and booking records exist. No estimated savings, utilization percentages or environmental impact figures are displayed." />
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Package, label: 'Asset utilization', detail: 'Active use compared with available inventory' },
          { icon: Wallet, label: 'Capital recovery', detail: 'Value from completed rental and sale activity' },
          { icon: ArrowDownUp, label: 'Asset circulation', detail: 'Movement through rent, sell and reuse paths' },
          { icon: Activity, label: 'Operational trends', detail: 'Changes across verified activity periods' },
        ].map((item) => {
          const Icon = item.icon
          return <div key={item.label} className="border border-[#2b2b2b]/20 p-4"><Icon className="size-4 text-[#2b2b2b]" /><p className="mt-5 text-sm font-semibold text-[#0d0d0d]">{item.label}</p><p className="mt-1 text-xs leading-5 text-[#2b2b2b]">{item.detail}</p></div>
        })}
      </section>
      <section className="space-y-4">
        <SectionHeading title="Performance overview" description="A reporting view based on your organization’s actual activity." />
        <div className="flex flex-wrap items-center gap-2 border-y border-[#2b2b2b]/20 py-3">
          {['Last 30 days', 'Last 90 days', 'Year to date'].map((period, index) => <span key={period} className={index === 0 ? 'bg-[#0d0d0d] px-3 py-1.5 text-xs font-semibold text-[#e6e6e6]' : 'border border-[#2b2b2b]/20 px-3 py-1.5 text-xs font-medium text-[#2b2b2b]'}>{period}</span>)}
        </div>
        <EmptyState icon={BarChart3} title="Insights will appear as activity grows" description="Once asset and transaction records are available, this space will show utilization trends, asset lifecycle distribution and capital recovery summaries." footnote="No analytics calculated yet" />
      </section>
    </div>
  )
}

export function SettingsPage() {
  const sections = [
    { id: 'organization', icon: Building2, title: 'Organization profile', description: 'Business name, registered details and operating location.' },
    { id: 'members', icon: Users, title: 'Members & access', description: 'Invite team members and assign workspace roles.' },
    { id: 'notifications', icon: Bell, title: 'Notifications', description: 'Choose which operational updates your team receives.' },
    { id: 'security', icon: ShieldCheck, title: 'Security', description: 'Authentication, sessions and account protection.' },
    { id: 'preferences', icon: Settings2, title: 'Workspace preferences', description: 'Default currency, locale and operational preferences.' },
  ]
  return (
    <div className="space-y-8">
      <PageHeading eyebrow="AssetLoop / Workspace" title="Settings" description="Manage the organization, access and preferences behind your AssetLoop workspace." />
      <ModuleNotice description="Settings are presented as a structured interface preview. Changes are not saved yet; organization management and account services must be connected before these controls can update live settings." />
      <div className="grid gap-8 lg:grid-cols-[230px_1fr]">
        <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto border-b border-[#2b2b2b]/20 pb-2 lg:flex-col lg:overflow-visible lg:border-b-0 lg:border-r lg:pb-0 lg:pr-5">
          {sections.map((section, index) => {
            const Icon = section.icon
            return <a key={section.id} href={'#' + section.id} className={'flex shrink-0 items-center gap-2 px-3 py-2.5 text-xs font-semibold transition-colors lg:w-full ' + (index === 0 ? 'bg-[#0d0d0d] text-[#e6e6e6]' : 'text-[#2b2b2b] hover:bg-[#2b2b2b]/[0.07]')}><Icon className="size-4" />{section.title}</a>
          })}
        </nav>
        <div className="min-w-0 space-y-8">
          <section id="organization" className="scroll-mt-28 space-y-4">
            <SectionHeading title="Organization profile" description="The identity associated with this workspace." />
            <div className="grid gap-4 border border-[#2b2b2b]/20 p-5 sm:grid-cols-2">
              <FilterField label="Organization name"><input disabled className={fieldClass} placeholder="Not configured" /></FilterField>
              <FilterField label="Business type"><select disabled className={fieldClass} defaultValue=""><option value="">Choose business type</option><option>Startup</option><option>Enterprise</option><option>Event organizer</option><option>Other</option></select></FilterField>
              <FilterField label="Operating location"><input disabled className={fieldClass} placeholder="City, region" /></FilterField>
              <FilterField label="Website"><input disabled className={fieldClass} placeholder="https://" /></FilterField>
            </div>
          </section>
          <section id="members" className="scroll-mt-28 space-y-4">
            <SectionHeading title="Members & access" description="Control who can access organization resources." action={<button disabled type="button" className="inline-flex h-8 items-center gap-2 border border-[#2b2b2b]/20 px-3 text-[11px] font-semibold text-[#2b2b2b]/60"><Plus className="size-3.5" /> Invite member</button>} />
            <div className="border border-[#2b2b2b]/20 p-4"><div className="flex items-center gap-3"><Users className="size-4 text-[#2b2b2b]" /><div><p className="text-xs font-semibold text-[#0d0d0d]">Role-based access</p><p className="mt-1 text-[11px] text-[#2b2b2b]">Owner, administrator and member permissions will be managed here.</p></div></div></div>
          </section>
          <section id="notifications" className="scroll-mt-28 space-y-4">
            <SectionHeading title="Notifications" description="Operational alerts for requests, bookings and account activity." />
            {['New request received', 'Request status changed', 'Booking confirmed or updated', 'Upcoming return reminder'].map((label) => <div key={label} className="flex items-center justify-between gap-4 border-b border-[#2b2b2b]/15 py-3"><span className="text-xs font-medium text-[#0d0d0d]">{label}</span><span className="border border-[#2b2b2b]/20 px-2 py-1 text-[10px] text-[#2b2b2b]">Not configured</span></div>)}
          </section>
          <section id="security" className="scroll-mt-28 space-y-4">
            <SectionHeading title="Security" description="Authentication and account protection settings." />
            <div className="border border-[#2b2b2b]/20 p-4"><div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 size-4 text-[#2b2b2b]" /><div><p className="text-xs font-semibold text-[#0d0d0d]">Authentication is not connected</p><p className="mt-1 text-[11px] leading-5 text-[#2b2b2b]">Sign-in methods, active sessions and security events will be available after authentication is implemented.</p></div></div></div>
          </section>
          <section id="preferences" className="scroll-mt-28 space-y-4">
            <SectionHeading title="Workspace preferences" description="Defaults used throughout the AssetLoop workspace." />
            <div className="grid gap-4 border border-[#2b2b2b]/20 p-5 sm:grid-cols-2">
              <FilterField label="Default currency"><select disabled className={fieldClass} defaultValue=""><option value="">Select currency</option><option>INR — Indian Rupee</option><option>USD — US Dollar</option></select></FilterField>
              <FilterField label="Date format"><select disabled className={fieldClass} defaultValue=""><option value="">Select format</option><option>DD / MM / YYYY</option><option>MM / DD / YYYY</option><option>YYYY / MM / DD</option></select></FilterField>
            </div>
          </section>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2b2b2b]/20 pt-5"><p className="text-[11px] text-[#2b2b2b]">Settings cannot be saved until the workspace services are connected.</p><button disabled type="button" className="h-9 bg-[#2b2b2b]/20 px-4 text-xs font-semibold text-[#2b2b2b]/60">Save changes</button></div>
        </div>
      </div>
    </div>
  )
}
