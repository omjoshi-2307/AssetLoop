import { updateWorkspaceState, useWorkspaceState } from './store'
import { LocalDataNote, PageHeading } from '@/components/workspace/WorkspacePrimitives'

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
