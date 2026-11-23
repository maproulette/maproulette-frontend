import { AlertCircle } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/Alert'
import { Panel } from '@/components/ui/Panel'
import { Spinner } from '@/components/ui/Spinner'
import { useIntl } from '@/i18n'
import {
  CHALLENGE_STATUS_DELETING_TASKS,
  CHALLENGE_STATUS_FAILED,
  CHALLENGE_STATUS_PARTIALLY_LOADED,
} from '@/lib/challengeStatus'
import type { Challenge } from '@/types/Challenge'

export const ChallengeStatusIndicator = ({ challenge }: { challenge: Challenge }) => {
  const { t } = useIntl()
  const { status, statusMessage } = challenge

  // Failed status
  if (status === CHALLENGE_STATUS_FAILED) {
    // Helper function to strip HTML tags and decode entities (works in React/SSR)
    const sanitizeMessage = (message: string | null | undefined): string => {
      if (!message) return ''
      let decoded = message
      // First, decode common HTML entities
      decoded = decoded
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, ' ')
        .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
        .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
      // Remove all HTML tags
      decoded = decoded.replace(/<[^>]*>/g, '')
      // Clean up extra whitespace
      decoded = decoded.replace(/\s+/g, ' ').trim()
      return decoded
    }

    const sanitizedMessage = sanitizeMessage(statusMessage)

    return (
      <Alert variant="destructive" className="mb-4">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>
          {t({
            id: 'manageChallengeDetail.statusIndicator.failedTitle',
            defaultMessage: 'Tasks Failed to Build',
          })}
        </AlertTitle>
        <AlertDescription>
          {sanitizedMessage ? (
            <Panel
              tone="danger"
              padding="sm"
              className="mt-2 max-h-64 overflow-y-auto overflow-x-hidden"
            >
              <pre className="whitespace-pre-wrap break-words break-all text-xs">
                {sanitizedMessage}
              </pre>
            </Panel>
          ) : (
            <p className="mt-2 text-sm">
              {t({
                id: 'manageChallengeDetail.statusIndicator.failedBody',
                defaultMessage:
                  'The challenge failed to build tasks. Please check the challenge configuration and try again.',
              })}
            </p>
          )}
        </AlertDescription>
      </Alert>
    )
  }

  // Partially loaded status
  if (status === CHALLENGE_STATUS_PARTIALLY_LOADED) {
    return (
      <Alert className="mb-4 border-warning/40 bg-warning/10">
        <AlertCircle className="h-4 w-4 text-warning" />
        <AlertTitle>
          {t({
            id: 'manageChallengeDetail.statusIndicator.partiallyLoadedTitle',
            defaultMessage: 'Challenge Partially Loaded',
          })}
        </AlertTitle>
        <AlertDescription className="text-fg">
          <p className="text-sm">
            {t({
              id: 'manageChallengeDetail.statusIndicator.partiallyLoadedBody',
              defaultMessage:
                'This challenge is partially loaded. Some tasks may not be available yet.',
            })}
          </p>
        </AlertDescription>
      </Alert>
    )
  }

  // Deleting tasks status
  if (status === CHALLENGE_STATUS_DELETING_TASKS) {
    return (
      <Alert className="mb-4 border-warning/40 bg-warning/10">
        <Spinner className="text-warning" />
        <AlertTitle>
          {t({
            id: 'manageChallengeDetail.statusIndicator.deletingTitle',
            defaultMessage: 'Deleting Tasks...',
          })}
        </AlertTitle>
        <AlertDescription className="text-fg">
          <p className="text-sm">
            {t({
              id: 'manageChallengeDetail.statusIndicator.deletingBody',
              defaultMessage: 'Tasks are being deleted. Please wait...',
            })}
          </p>
        </AlertDescription>
      </Alert>
    )
  }

  return null
}
