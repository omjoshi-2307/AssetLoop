import { useState } from 'react'
import { Eye, MapPin, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  AssetStatusBadge,
  WorkflowBadge,
} from '@/features/dashboard/components/StatusBadges'
import type {
  AssetStatus,
  AssetWorkflow,
  RecentAssetListing,
} from '@/features/dashboard/types'
import { cn } from '@/lib/utils'

interface RecentAssetListingsProps {
  listings: readonly RecentAssetListing[]
  searchQuery: string
  onClearSearch: () => void
}

type WorkflowFilter = 'ALL' | AssetWorkflow
type StatusFilter = 'ALL' | AssetStatus

const STATUS_OPTIONS: readonly StatusFilter[] = [
  'ALL',
  'Available',
  'Rented',
  'Pending',
  'Maintenance',
]

/**
 * Responsive Recent Asset Listings table (desktop) and card stack (mobile) with read-only detail preview.
 */
export function RecentAssetListings({
  listings,
  searchQuery,
  onClearSearch,
}: RecentAssetListingsProps) {
  const [workflowFilter, setWorkflowFilter] = useState<WorkflowFilter>('ALL')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [selectedAsset, setSelectedAsset] = useState<RecentAssetListing | null>(
    null,
  )

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filteredListings = listings.filter((item) => {
    const matchesWorkflow =
      workflowFilter === 'ALL' || item.workflow === workflowFilter
    const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter
    if (!matchesWorkflow || !matchesStatus) return false
    if (!normalizedQuery) return true
    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.sku.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery) ||
      item.location.toLowerCase().includes(normalizedQuery) ||
      item.ownerUnit.toLowerCase().includes(normalizedQuery)
    )
  })

  function handleWorkflowChange(value: string) {
    if (
      value === 'ALL' ||
      value === 'RENT' ||
      value === 'SELL' ||
      value === 'REUSE'
    ) {
      setWorkflowFilter(value)
    }
  }

  return (
    <>
      <Card className="border border-border bg-card shadow-xs ring-0">
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-base font-semibold text-foreground">
                  Recent Asset Listings
                </CardTitle>
                <Badge
                  variant="outline"
                  className="border-border bg-background text-[11px] font-medium text-muted-foreground tabular-nums"
                >
                  {filteredListings.length} of {listings.length}
                </Badge>
                {searchQuery.trim() && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={onClearSearch}
                    className="gap-1 border-[#0d0d0d] bg-[#2b2b2b]/[0.08] text-[#0d0d0d] hover:bg-white"
                  >
                    Search: &ldquo;{searchQuery.trim()}&rdquo;
                    <X className="size-3" aria-hidden="true" />
                  </Button>
                )}
              </div>
              <CardDescription className="mt-1">
                Sample fleet and surplus equipment registered across RENT, SELL,
                and REUSE
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Tabs value={workflowFilter} onValueChange={handleWorkflowChange}>
                <TabsList className="bg-muted">
                  <TabsTrigger value="ALL" className="px-2.5 text-xs">
                    All Flows
                  </TabsTrigger>
                  <TabsTrigger value="RENT" className="px-2.5 text-xs">
                    RENT
                  </TabsTrigger>
                  <TabsTrigger value="SELL" className="px-2.5 text-xs">
                    SELL
                  </TabsTrigger>
                  <TabsTrigger value="REUSE" className="px-2.5 text-xs">
                    REUSE
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-muted-foreground">
              Status:
            </span>
            {STATUS_OPTIONS.map((status) => (
              <Button
                key={status}
                type="button"
                size="xs"
                variant={statusFilter === status ? 'default' : 'outline'}
                onClick={() => setStatusFilter(status)}
              >
                {status === 'ALL' ? 'All Statuses' : status}
              </Button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {filteredListings.length === 0 ? (
            <div className="m-6 flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-background p-8 text-center">
              <p className="text-sm font-medium text-foreground">
                No asset listings match the current filters
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try adjusting workflow, status, or clearing the search query.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {(workflowFilter !== 'ALL' || statusFilter !== 'ALL') && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setWorkflowFilter('ALL')
                      setStatusFilter('ALL')
                    }}
                  >
                    Reset Filters
                  </Button>
                )}
                {searchQuery.trim() && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onClearSearch}
                  >
                    Clear Search
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Desktop & Tablet Table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead className="pl-6">Asset</TableHead>
                      <TableHead>Workflow</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Terms (Demo)</TableHead>
                      <TableHead>Utilization</TableHead>
                      <TableHead className="pr-6 text-right">Preview</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredListings.map((asset) => (
                      <TableRow
                        key={asset.id}
                        className="cursor-pointer"
                        onClick={() => setSelectedAsset(asset)}
                      >
                        <TableCell className="pl-6">
                          <div className="min-w-0">
                            <p className="font-medium text-foreground">
                              {asset.name}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              <span className="font-mono">{asset.sku}</span> ·{' '}
                              {asset.category}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <WorkflowBadge workflow={asset.workflow} />
                        </TableCell>
                        <TableCell>
                          <AssetStatusBadge status={asset.status} />
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                            {asset.location}
                          </span>
                        </TableCell>
                        <TableCell className="font-medium text-foreground tabular-nums">
                          {asset.termsDisplay}
                        </TableCell>
                        <TableCell>
                          <div className="flex w-28 items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#2b2b2b]/[0.08]">
                              <div
                                className={cn(
                                  'h-full rounded-full',
                                  asset.utilizationPct >= 75
                                    ? 'bg-primary'
                                    : asset.utilizationPct >= 55
                                      ? 'bg-teal'
                                      : 'bg-warning',
                                )}
                                style={{ width: `${asset.utilizationPct}%` }}
                              />
                            </div>
                            <span className="text-xs font-medium text-muted-foreground tabular-nums">
                              {asset.utilizationPct}%
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="pr-6 text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={(event) => {
                              event.stopPropagation()
                              setSelectedAsset(asset)
                            }}
                            aria-label={`Inspect ${asset.name}`}
                          >
                            <Eye className="size-4 text-muted-foreground" aria-hidden="true" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Card List */}
              <div className="divide-y divide-border md:hidden">
                {filteredListings.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => setSelectedAsset(asset)}
                    className="flex w-full flex-col gap-3 p-4 text-left transition-colors hover:bg-muted/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">
                          {asset.name}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          <span className="font-mono">{asset.sku}</span> ·{' '}
                          {asset.category}
                        </p>
                      </div>
                      <WorkflowBadge workflow={asset.workflow} />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <AssetStatusBadge status={asset.status} />
                      <span className="font-medium text-foreground tabular-nums">
                        {asset.termsDisplay}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5" aria-hidden="true" />
                        {asset.location}
                      </span>
                      <span className="tabular-nums">
                        {asset.utilizationPct}% utilized
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Read-only Asset Detail Preview Sheet */}
      <Sheet
        open={selectedAsset !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedAsset(null)
        }}
      >
        <SheetContent side="right" className="w-full sm:max-w-md">
          {selectedAsset && (
            <>
              <SheetHeader className="border-b border-border pb-4">
                <div className="flex items-center gap-2">
                  <WorkflowBadge workflow={selectedAsset.workflow} />
                  <AssetStatusBadge status={selectedAsset.status} />
                </div>
                <SheetTitle className="mt-2 text-lg">
                  {selectedAsset.name}
                </SheetTitle>
                <SheetDescription>
                  <span className="font-mono">{selectedAsset.sku}</span> ·{' '}
                  {selectedAsset.category}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-4 px-4 py-2 text-sm">
                <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-background p-3.5">
                  <div>
                    <p className="text-xs text-muted-foreground">Location</p>
                    <p className="mt-0.5 font-medium text-foreground">
                      {selectedAsset.location}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Terms</p>
                    <p className="mt-0.5 font-medium text-foreground tabular-nums">
                      {selectedAsset.termsDisplay}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Condition</p>
                    <p className="mt-0.5 font-medium text-foreground">
                      {selectedAsset.condition}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Owner Unit</p>
                    <p className="mt-0.5 font-medium text-foreground">
                      {selectedAsset.ownerUnit}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 rounded-lg border border-border p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-muted-foreground">
                      90-Day Utilization Rate
                    </span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {selectedAsset.utilizationPct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#2b2b2b]/[0.08]">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${selectedAsset.utilizationPct}%` }}
                    />
                  </div>
                  <p className="pt-1 text-xs text-muted-foreground">
                    {selectedAsset.updatedAt}
                  </p>
                </div>

                <div className="rounded-lg border border-dashed border-border bg-muted/40 p-3.5 text-xs text-muted-foreground">
                  <p className="font-medium text-foreground">
                    Frontend Demo Record
                  </p>
                  <p className="mt-1">
                    Displayed for dashboard visualization only. Asset booking,
                    request submission, and live Supabase persistence arrive in
                    later phases.
                  </p>
                </div>
              </div>

              <SheetFooter className="border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedAsset(null)}
                >
                  Close Preview
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
