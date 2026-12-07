import type { ReactNode } from 'react'
import { TooltipProvider } from '@/components/ui/tooltip'

interface AppProvidersProps {
  children: ReactNode
}

/**
 * Top-level application providers wrapper.
 * Wraps shared UI context providers (tooltips, future auth/query providers).
 */
export function AppProviders({ children }: AppProvidersProps) {
  return <TooltipProvider delay={150}>{children}</TooltipProvider>
}
