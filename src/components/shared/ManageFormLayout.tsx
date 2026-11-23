import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/Skeleton'
import { AuthGuard } from '@/lib/AuthGuard'
import { cn } from '@/lib/utils'

export const ManageFormLayout = ({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) => (
  <AuthGuard>
    <div className={cn('flex min-h-0 flex-1 flex-col overflow-hidden', className)}>{children}</div>
  </AuthGuard>
)

/**
 * A form page's heading. `step` goes in the corner, like "Step 1 of 3", and
 * `aside` goes there instead when there's no step.
 */
export const FormHeader = ({
  step,
  aside,
  title,
  description,
}: {
  step?: string
  aside?: ReactNode
  title: string
  description?: ReactNode
}) => (
  <div className="mb-4 flex shrink-0 items-start gap-4">
    <div className="min-w-0 flex-1 space-y-1">
      <h2 className="font-semibold text-fg text-lg">{title}</h2>
      {description && <p className="text-fg-muted text-sm">{description}</p>}
    </div>
    {step ? (
      <p className="shrink-0 pt-1 font-semibold text-link text-xs uppercase tracking-wide">
        {step}
      </p>
    ) : (
      aside && <p className="shrink-0 pt-1 text-fg-muted text-sm">{aside}</p>
    )}
  </div>
)

/** A form page's card. It fills the page, or with `fit`, is sized to its content. */
export const FormCard = ({
  step,
  aside,
  title,
  description,
  isLoading,
  fit,
  children,
}: {
  step?: string
  aside?: ReactNode
  title: string
  description?: ReactNode
  isLoading?: boolean
  fit?: boolean
  children?: ReactNode
}) => (
  <div
    className={cn(
      'mx-auto flex min-h-0 w-full max-w-4xl flex-col rounded-lg border-gradient bg-panel p-6 shadow-sm',
      !fit && 'flex-1'
    )}
  >
    <FormHeader step={step} aside={aside} title={title} description={description} />
    {isLoading ? (
      <div className="space-y-6">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    ) : fit ? (
      children
    ) : (
      <div className="relative min-h-0 flex-1 overflow-hidden">{children}</div>
    )}
  </div>
)
