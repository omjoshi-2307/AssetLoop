import { updateWorkspaceState, useWorkspaceState } from './store'
import { LocalDataNote, PageHeading } from '@/components/workspace/WorkspacePrimitives'

export function AnalyticsPage() {
  const state = useWorkspaceState()
  const activeQuantity = state.bookings
    .filter((booking) => booking.status !== 'Cancelled' && booking.status !== 'Completed')
    .reduce((sum, booking) => sum + booking.quantity, 0)
  const totalQuantity = state.assets.reduce((sum, asset) => sum + asset.quantity, 0)
  const stats = [
    { label: 'Listed assets', value: state.assets.length },
    { label: 'Total units listed', value: totalQuantity },
    { label: 'Reserved units', value: activeQuantity },
    { label: 'Requests in this browser', value: state.requests.length },
  ]

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="AssetLoop / Intelligence"
        title="Analytics"
        description="A summary of published marketplace inventory and this browser’s local request and booking activity. Figures are calculated from actual records, not sample metrics."
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((item) => (
          <div key={item.label} className="surface-panel p-5">
            <p className="text-3xl font-semibold tabular-nums text-foreground">{item.value}</p>
            <p className="mt-2 text-xs text-muted-foreground">{item.label}</p>
          </div>
        ))}
      </div>
      <section className="surface-panel space-y-3 p-5">
        <h2 className="text-base font-semibold text-foreground">Utilization by path</h2>
        {(['RENT', 'SELL', 'REUSE'] as const).map((path) => (
          <div key={path} className="flex items-center justify-between border-b border-border py-3 last:border-0">
            <span className="text-xs font-semibold">{path}</span>
            <span className="text-xs text-muted-foreground">{state.assets.filter((asset) => asset.path === path).length} listings</span>
          </div>
        ))}
      </section>
    </div>
  )
}

export function SettingsPage() {
  const state = useWorkspaceState()

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="AssetLoop / Workspace"
        title="Settings"
        description="Understand which records are shared through the database and which remain in this browser."
      />
      <section className="surface-panel space-y-4 p-5">
        <h2 className="text-base font-semibold text-foreground">Browser workspace</h2>
        <p className="text-xs leading-6 text-muted-foreground">
          Published asset listings are loaded from the shared database. This browser currently caches {state.requirements.length} requirement(s), {state.requests.length} request(s) and {state.bookings.length} booking(s).
        </p>
        <LocalDataNote />
        <button
          type="button"
          className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
          onClick={() => {
            if (window.confirm('Clear this browser’s local requirements, requests and booking details? Published database listings will remain available.')) {
              updateWorkspaceState(() => ({ assets: [], requirements: [], requests: [], bookings: [] }))
            }
          }}
        >
          Clear local workspace cache
        </button>
      </section>
    </div>
  )
}
