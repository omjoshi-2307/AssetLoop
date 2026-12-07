import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { AppRouteDefinition } from '@/types/navigation'

interface RoutePlaceholderProps {
  route: AppRouteDefinition
  isNotFound?: boolean
}

/**
 * Structured Sapphire & Slate placeholder view for modules scheduled after Phase 2.
 */
export function RoutePlaceholder({
  route,
  isNotFound = false,
}: RoutePlaceholderProps) {
  const navigate = useNavigate()
  const Icon = route.icon

  return (
    <Card className="border border-border bg-card shadow-xs ring-0">
      <CardHeader className="border-b border-border pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <Icon className="size-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-lg font-semibold text-foreground">
                {route.label}
              </CardTitle>
              <CardDescription>{route.description}</CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-xs text-muted-foreground">
              {route.module}
            </Badge>
            <Badge variant="secondary" className="font-mono text-xs">
              {route.path}
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        <div className="flex flex-col justify-between gap-4 rounded-lg border border-dashed border-border bg-background p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">
              {isNotFound
                ? 'Route not found in workspace navigation'
                : `${route.label} module planned for upcoming phase`}
            </p>
            <p className="text-xs text-muted-foreground">
              {isNotFound
                ? 'Select a module from the sidebar or return to the Overview dashboard.'
                : 'Navigation shell and route entry are active. Feature workflows and Supabase integration will be implemented in subsequent phases.'}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/')}
            className="shrink-0"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Overview
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
