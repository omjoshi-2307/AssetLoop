import { useState, type FormEvent } from 'react'
import { ClipboardCopy, KeyRound, RefreshCw, Save, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PageHeading } from '@/components/workspace/WorkspacePrimitives'
import { ASSET_CATEGORIES, type AssetCondition, type AssetPriceUnit } from '@/features/workspace/domain'
import {
  fetchManagedAsset,
  rotateManagedAssetKey,
  updateManagedAsset,
  type AssetListingEvent,
  type ManagedAsset,
} from '@/features/workspace/api'

const fieldClass = 'h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30'
const textAreaClass = 'min-h-28 w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30'

type EditableAsset = Pick<ManagedAsset,
  'title' | 'description' | 'category' | 'condition' | 'location' |
  'price' | 'currency' | 'priceUnit' | 'availableFrom' | 'availableTo' | 'status'
>

const CONDITIONS: AssetCondition[] = ['New', 'Good', 'Fair', 'Needs repair']

function toEditable(asset: ManagedAsset): EditableAsset {
  return {
    title: asset.title,
    description: asset.description,
    category: asset.category,
    condition: asset.condition as AssetCondition,
    location: asset.location,
    price: asset.price,
    currency: asset.currency,
    priceUnit: asset.priceUnit,
    availableFrom: asset.availableFrom,
    availableTo: asset.availableTo,
    status: asset.status,
  }
}

function eventLabel(event: AssetListingEvent): string {
  const labels: Record<string, string> = {
    listing_updated: 'Listing details updated',
    listing_paused: 'Listing paused',
    listing_activated: 'Listing activated',
    listing_closed: 'Listing closed',
    owner_key_rotated: 'Owner access key rotated',
  }
  return labels[event.type] ?? 'Listing activity'
}

export function AssetManagementPage() {
  const [ownerKey, setOwnerKey] = useState('')
  const [asset, setAsset] = useState<ManagedAsset | null>(null)
  const [form, setForm] = useState<EditableAsset | null>(null)
  const [history, setHistory] = useState<AssetListingEvent[]>([])
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [rotating, setRotating] = useState(false)
  const [newKey, setNewKey] = useState('')
  const [copied, setCopied] = useState(false)

  function update<K extends keyof EditableAsset>(key: K, value: EditableAsset[K]) {
    setForm((current) => current ? { ...current, [key]: value } : current)
  }

  async function load(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    if (!ownerKey.trim() || loading) return
    setLoading(true)
    setError('')
    setNotice('')
    try {
      const result = await fetchManagedAsset(ownerKey.trim())
      setAsset(result.asset)
      setForm(toEditable(result.asset))
      setHistory(result.history)
      setNewKey('')
      setNotice('Listing loaded. The owner key remains in this page’s memory only.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The listing could not be loaded.')
      setAsset(null)
      setForm(null)
      setHistory([])
    } finally {
      setLoading(false)
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form || saving) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const updated = await updateManagedAsset(ownerKey.trim(), form)
      setAsset(updated)
      setForm(toEditable(updated))
      const refreshed = await fetchManagedAsset(ownerKey.trim())
      setHistory(refreshed.history)
      setNotice('Listing changes saved.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The listing could not be updated.')
    } finally {
      setSaving(false)
    }
  }

  async function rotateKey() {
    if (!ownerKey.trim() || rotating) return
    const confirmed = window.confirm('Rotate this listing’s owner key? The current key will stop working immediately.')
    if (!confirmed) return
    setRotating(true)
    setError('')
    setNotice('')
    try {
      const nextKey = await rotateManagedAssetKey(ownerKey.trim())
      setOwnerKey(nextKey)
      setNewKey(nextKey)
      setCopied(false)
      const refreshed = await fetchManagedAsset(nextKey)
      setAsset(refreshed.asset)
      setForm(toEditable(refreshed.asset))
      setHistory(refreshed.history)
      setNotice('Owner key rotated. Save the new key now; it will not be shown again.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The owner key could not be rotated.')
    } finally {
      setRotating(false)
    }
  }

  async function copyNewKey() {
    try {
      await navigator.clipboard.writeText(newKey)
      setCopied(true)
    } catch {
      setError('Clipboard access is unavailable. Select and copy the new key manually.')
    }
  }

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="AssetLoop / Owner controls"
        title="Manage a listing"
        description="Use the one-time owner access key to edit listing details, control visibility and review management activity."
      />

      <section className="surface-panel space-y-4 p-5 sm:p-6" aria-labelledby="owner-access-title">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground">
            <KeyRound className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="owner-access-title" className="text-sm font-semibold text-foreground">Listing owner access</h2>
            <p className="mt-1 text-xs leading-6 text-muted-foreground">Paste the owner key saved when the listing was published. It is held in page memory and is never written to browser storage.</p>
          </div>
        </div>
        <form onSubmit={load} className="flex flex-col gap-2 sm:flex-row">
          <Input
            type="password"
            autoComplete="off"
            value={ownerKey}
            onChange={(event) => setOwnerKey(event.target.value)}
            placeholder="Paste owner access key"
            aria-label="Owner access key"
          />
          <Button type="submit" disabled={loading || !ownerKey.trim()}>
            {loading ? <RefreshCw className="animate-spin" data-icon="inline-start" /> : <ShieldCheck data-icon="inline-start" />}
            {loading ? 'Loading…' : 'Load listing'}
          </Button>
        </form>
      </section>

      {error ? <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-xs leading-6 text-foreground">{error}</div> : null}
      {notice ? <div role="status" className="rounded-lg border border-border bg-card px-4 py-3 text-xs leading-6 text-foreground">{notice}</div> : null}

      {newKey ? (
        <section className="surface-panel space-y-3 p-5" aria-labelledby="new-key-title">
          <h2 id="new-key-title" className="text-sm font-semibold text-foreground">Save your new owner key</h2>
          <p className="text-xs leading-6 text-muted-foreground">The previous key has been revoked. This new key is displayed only until you leave this page or rotate it again.</p>
          <code className="block break-all rounded-lg bg-secondary p-3 text-xs text-foreground">{newKey}</code>
          <Button type="button" size="sm" onClick={copyNewKey}>
            <ClipboardCopy data-icon="inline-start" /> {copied ? 'Copied' : 'Copy new key'}
          </Button>
        </section>
      ) : null}

      {asset && form ? (
        <>
          <section className="surface-panel space-y-5 p-5 sm:p-6" aria-labelledby="listing-editor-title">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="editorial-eyebrow">Listing details</p>
                <h2 id="listing-editor-title" className="mt-2 text-lg font-semibold tracking-tight text-foreground">{asset.title}</h2>
                <p className="mt-1 text-xs text-muted-foreground">ID: <span className="font-mono">{asset.id}</span></p>
              </div>
              <span className="rounded-full border border-border px-3 py-1 text-[11px] font-semibold capitalize text-foreground">{asset.status}</span>
            </div>
            <form onSubmit={save} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-medium text-foreground">Asset title
                  <Input value={form.title} onChange={(event) => update('title', event.target.value)} maxLength={120} required />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-foreground">Category
                  <select className={fieldClass} value={form.category} onChange={(event) => update('category', event.target.value)}>{ASSET_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select>
                </label>
                <label className="space-y-1.5 text-xs font-medium text-foreground">Condition
                  <select className={fieldClass} value={form.condition} onChange={(event) => update('condition', event.target.value as AssetCondition)}>{CONDITIONS.map((condition) => <option key={condition}>{condition}</option>)}</select>
                </label>
                <label className="space-y-1.5 text-xs font-medium text-foreground">Location
                  <Input value={form.location} onChange={(event) => update('location', event.target.value)} maxLength={160} required />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-foreground">Price per unit
                  <Input type="number" min="0" step="0.01" value={String(form.price)} onChange={(event) => update('price', Number(event.target.value))} required />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-foreground">Billing period
                  <select className={fieldClass} value={form.priceUnit} onChange={(event) => update('priceUnit', event.target.value as AssetPriceUnit)}>
                    {asset.path === 'RENT' ? <>
                      <option value="per_day">Per day</option>
                      <option value="per_week">Per week (7-day blocks)</option>
                      <option value="per_30_days">Per 30 days</option>
                      <option value="per_booking">Per booking</option>
                    </> : <option value="per_unit">Per unit</option>}
                  </select>
                </label>
                <label className="space-y-1.5 text-xs font-medium text-foreground">Currency
                  <Input value={form.currency} onChange={(event) => update('currency', event.target.value.toUpperCase())} maxLength={3} required />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-foreground">Available from
                  <Input type="date" value={form.availableFrom} onChange={(event) => update('availableFrom', event.target.value)} required />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-foreground">Available until
                  <Input type="date" value={form.availableTo} onChange={(event) => update('availableTo', event.target.value)} required />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-foreground sm:col-span-2">Description
                  <textarea className={textAreaClass} value={form.description} onChange={(event) => update('description', event.target.value)} maxLength={3000} required />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-foreground">Listing visibility
                  <select className={fieldClass} value={form.status} onChange={(event) => update('status', event.target.value as EditableAsset['status'])}>
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                    <option value="closed">Closed</option>
                  </select>
                </label>
              </div>
              <p className="text-xs leading-6 text-muted-foreground">Quantity and utilization path are locked in this first management release. Availability edits cannot exclude upcoming or active bookings. Pausing or closing requires unresolved requests to be handled first.</p>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={saving}>
                  <Save data-icon="inline-start" /> {saving ? 'Saving…' : 'Save changes'}
                </Button>
                <Button type="button" variant="outline" onClick={rotateKey} disabled={rotating}>
                  <KeyRound data-icon="inline-start" /> {rotating ? 'Rotating…' : 'Rotate owner key'}
                </Button>
              </div>
            </form>
          </section>

          <section className="surface-panel p-5 sm:p-6" aria-labelledby="inventory-history-title">
            <div className="mb-4">
              <p className="editorial-eyebrow">Audit trail</p>
              <h2 id="inventory-history-title" className="mt-2 text-lg font-semibold tracking-tight text-foreground">Listing history</h2>
            </div>
            {history.length ? (
              <ol className="space-y-3">
                {history.map((event) => (
                  <li key={event.id} className="flex flex-col gap-1 border-l-2 border-border pl-4">
                    <span className="text-xs font-semibold text-foreground">{eventLabel(event)}</span>
                    <time className="text-[11px] text-muted-foreground" dateTime={event.createdAt}>{new Date(event.createdAt).toLocaleString()}</time>
                    {event.changedFields.length ? <p className="text-[11px] text-muted-foreground">Changed: {event.changedFields.join(', ')}</p> : null}
                  </li>
                ))}
              </ol>
            ) : <p className="text-xs leading-6 text-muted-foreground">No management events have been recorded yet. New changes will appear here.</p>}
          </section>
        </>
      ) : null}
    </div>
  )
}
