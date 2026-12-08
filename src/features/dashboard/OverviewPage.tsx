import { ArrowUpRight, Boxes, CalendarClock, ChartNoAxesCombined, ClipboardList, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useWorkspaceState } from '@/features/workspace/store'

export function OverviewPage() {
  const state = useWorkspaceState()
  const pending = state.requests.filter((request) => request.status === 'Pending').length
  const reservedUnits = state.bookings.filter((booking) => booking.status === 'Upcoming' || booking.status === 'Active').reduce((sum, booking) => sum + booking.quantity, 0)
  const stats = [
    { label: 'Asset listings', value: state.assets.length, path: '/app/assets', icon: Boxes },
    { label: 'Open requests', value: pending, path: '/app/requests', icon: ClipboardList },
    { label: 'Reserved units', value: reservedUnits, path: '/app/bookings', icon: CalendarClock },
    { label: 'Requirements', value: state.requirements.length, path: '/app/smartmatch', icon: ChartNoAxesCombined },
  ]
  return <div className="space-y-9">
    <section className="grid gap-6 border-b border-[#2b2b2b]/20 pb-8 lg:grid-cols-[1fr_auto] lg:items-end">
      <div className="max-w-3xl"><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#2b2b2b]">AssetLoop / Workspace</p><h1 className="mt-3 text-4xl font-semibold leading-[1.02] tracking-[-0.055em] text-[#0d0d0d] sm:text-5xl">Your resources,<br className="hidden sm:block" /> in motion.</h1><p className="mt-4 max-w-2xl text-sm leading-7 text-[#2b2b2b] sm:text-base">List underused business assets, turn operational needs into structured requirements and move suitable resources into use.</p></div>
      <div className="flex flex-wrap gap-2"><Link to="/app/smartmatch" className="inline-flex h-11 items-center gap-2 border border-[#2b2b2b]/25 px-4 text-sm font-semibold text-[#0d0d0d] hover:bg-[#2b2b2b]/10"><Sparkles className="size-4" /> SmartMatch</Link><Link to="/app/assets" className="inline-flex h-11 items-center gap-2 bg-[#0d0d0d] px-4 text-sm font-semibold text-[#e6e6e6] hover:bg-[#2b2b2b]"><Boxes className="size-4" /> Add an asset <ArrowUpRight className="size-3.5" /></Link></div>
    </section>
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{stats.map((item) => <Link key={item.label} to={item.path} className="border border-[#2b2b2b]/20 p-5 transition-colors hover:bg-[#2b2b2b]/[0.04]"><div className="flex items-center justify-between"><item.icon className="size-4 text-[#2b2b2b]" /><ArrowUpRight className="size-3.5 text-[#2b2b2b]" /></div><p className="mt-5 text-3xl font-semibold tracking-tight text-[#0d0d0d]">{item.value}</p><p className="mt-1 text-xs text-[#2b2b2b]">{item.label}</p></Link>)}</section>
    <section className="space-y-4"><div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2b2b2b]">Core workflow</p><h2 className="mt-1 text-xl font-semibold tracking-tight text-[#0d0d0d]">From idle inventory to useful resources</h2></div><div className="grid gap-0 border-y border-[#2b2b2b]/20 md:grid-cols-3">{[{ title: 'List assets', detail: 'Describe equipment, quantity, condition, location and availability.', path: '/app/assets', icon: Boxes },{ title: 'Match requirements', detail: 'Compare real listings against category, quantity, location, budget and dates.', path: '/app/smartmatch', icon: Sparkles },{ title: 'Manage requests', detail: 'Review enquiries and convert approved rental requests into bookings.', path: '/app/requests', icon: ClipboardList }].map((item,index)=><Link key={item.title} to={item.path} className="group flex min-h-44 flex-col border-b border-[#2b2b2b]/15 px-4 py-5 transition-colors hover:bg-[#2b2b2b]/[0.04] sm:px-6 md:border-b-0 md:border-r md:last:border-r-0"><div className="flex items-center justify-between"><span className="text-[10px] font-semibold tracking-[0.16em] text-[#2b2b2b]">0{index+1}</span><item.icon className="size-4 text-[#2b2b2b]" /></div><h3 className="mt-5 text-base font-semibold text-[#0d0d0d]">{item.title}</h3><p className="mt-2 text-xs leading-6 text-[#2b2b2b]">{item.detail}</p><span className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-semibold text-[#0d0d0d]">Open module <ArrowUpRight className="size-3.5" /></span></Link>)}</div></section>
    <section className="flex flex-col gap-3 border-t border-[#2b2b2b]/20 pt-6 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold text-[#0d0d0d]">A practical asset lifecycle</p><p className="mt-1 text-xs text-[#2b2b2b]">RENT for temporary access · SELL for capital recovery · REUSE to extend useful life</p></div><p className="text-[10px] leading-5 text-[#2b2b2b]">Prototype records are stored locally in this browser.</p></section>
  </div>
}
