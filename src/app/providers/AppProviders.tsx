import { useEffect, type ReactNode } from 'react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { hydrateWorkspaceAssets } from '@/features/workspace/store'

interface AppProvidersProps {
  children: ReactNode
}

/**
 * Top-level application providers wrapper.
 * Wraps shared UI context providers and hydrates published asset listings.
 */
export function AppProviders({ children }: AppProvidersProps) {
  useEffect(() => {
    void hydrateWorkspaceAssets().catch(() => undefined)
  }, [])

  return <TooltipProvider delay={150}>{children}</TooltipProvider>
}
