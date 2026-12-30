import { clearWorkspaceData, exportWorkspaceData, hydrateWorkspaceAssets, useWorkspaceState, useWorkspaceStorageStatus } from './store'
import { LocalDataNote, PageHeading } from '@/components/workspace/WorkspacePrimitives'
import { useState } from 'react'

export function SettingsPage() {
  const state = useWorkspaceState()
  const storageStatus = useWorkspaceStorageStatus()
  const [notice, setNotice] = useState('')

  function downloadExport() {
    try {
      const file = new Blob([exportWorkspaceData()], { type: 'application/json;charset=utf-8' })
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = `assetloop-workspace-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setNotice('Workspace export prepared. Review the file before sharing it; it may contain contact details and locally cached records.')
    } catch {
      setNotice('The workspace export could not be created in this browser.')
    }
  }

  function clearLocalCache() {
    if (!window.confirm('Clear this browser’s cached requirements, requests, bookings and local drafts? This does not delete server-side listings, requests or bookings.')) return
    try {
      clearWorkspaceData()
      void hydrateWorkspaceAssets().catch(() => undefined)
      setNotice('Browser cache cleared. Published shared listings are being loaded again from the database.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The browser cache could not be cleared.')
    }
  }

  const storageMessage: Record<typeof storageStatus, string> = {
    ready: 'Browser storage is available.',
    migrated: 'Older workspace data was migrated to the current storage format.',
    recovered: 'Some invalid cached records were skipped. The remaining valid records are available.',
    corrupt: 'Stored workspace data could not be read. Avoid saving new records until you have reviewed the situation; clearing the cache will discard unreadable local data.',
    unavailable: 'Browser storage is unavailable. Changes may not persist after this session.',
  }

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="AssetLoop / Workspace"
        title="Settings"
        description="Manage browser-cached records, export your local workspace and understand how shared data is stored."
      />
      <section className="surface-panel space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="text-base font-semibold text-foreground">Browser workspace</h2>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">
            This browser currently caches {state.assets.filter((asset) => asset.storageScope !== 'shared').length} local draft(s), {state.requirements.length} requirement(s), {state.requests.length} request(s) and {state.bookings.length} booking(s). Shared marketplace listings are refreshed from the database.
          </p>
        </div>
        <div className="rounded-lg border border-border bg-secondary/35 px-4 py-3">
          <p className="text-xs font-semibold text-foreground">Storage status</p>
          <p role="status" className="mt-1 text-xs leading-5 text-muted-foreground">{storageMessage[storageStatus]}</p>
        </div>
        <LocalDataNote />
        <div className="space-y-2 text-xs leading-6 text-muted-foreground">
          <p>Local records remain in this browser profile until you clear the workspace cache or clear this site’s browser data. They are not automatically synchronized to another device.</p>
          <p>Owner and requester access keys are held in page memory only and are not included in workspace storage or exports.</p>
          <p>Clearing this cache does not delete server-side listings, requests or bookings. It only removes the browser’s saved copy and local drafts.</p>
        </div>
        {notice ? <p role="status" className="rounded-lg border border-border bg-card px-3 py-2 text-xs leading-5 text-foreground">{notice}</p> : null}
        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          <button
            type="button"
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            onClick={downloadExport}
          >
            Export workspace JSON
          </button>
          <button
            type="button"
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
            onClick={clearLocalCache}
          >
            Clear browser cache
          </button>
        </div>
      </section>
    </div>
  )
}
