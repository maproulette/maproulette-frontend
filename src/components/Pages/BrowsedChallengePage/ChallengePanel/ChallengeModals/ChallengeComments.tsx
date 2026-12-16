import { useInfiniteQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { MessageSquare, Send } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { challengeCommentsOptions, useAddChallengeComment } from '@/api/challenge'
import { useBrowsedChallengeContext } from '@/components/Pages/BrowsedChallengePage/contexts/BrowsedChallengeContext'
import { MarkdownContent } from '@/components/shared/MarkdownContent'
import { OsmUserLink } from '@/components/shared/OsmUserLink'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { ScrollArea } from '@/components/ui/ScrollArea'
import { Spinner } from '@/components/ui/Spinner'
import { Textarea } from '@/components/ui/Textarea'
import { useAuthContext } from '@/contexts/AuthContext'
import { useIntl } from '@/i18n'
import { formatDateTime } from '@/lib/date'
import { logger } from '@/lib/logger'
import { cn } from '@/lib/utils'

export const ChallengeComments = () => {
  const { t, locale } = useIntl()
  const { challenge } = useBrowsedChallengeContext()
  const challengeId = challenge.id
  const ownerId = challenge.owner.osm_id
  const { user } = useAuthContext()
  const [commentText, setCommentText] = useState('')
  const [showTaskComments, setShowTaskComments] = useState(false)
  const showTaskCommentsId = useId()
  const commentsEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const { data, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useInfiniteQuery(challengeCommentsOptions(challengeId, showTaskComments))
  const comments = data?.pages.flatMap((page) => page.items) ?? []

  const addCommentMutation = useAddChallengeComment()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!commentText.trim()) {
      toast.error(t({ id: 'common.pleaseEnterAComment', defaultMessage: 'Please enter a comment' }))
      return
    }
    if (!user) {
      toast.error(
        t({
          id: 'common.youMustBeLoggedInToComment',
          defaultMessage: 'You must be logged in to comment',
        })
      )
      return
    }
    addCommentMutation.mutate(
      { challengeId, comment: commentText.trim() },
      {
        onSuccess: () => {
          setCommentText('')
          toast.success(
            t({
              id: 'browsedChallengePage.challengeModals.comments.addSuccess',
              defaultMessage: 'Comment added successfully',
            })
          )
          setTimeout(() => {
            commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
          }, 100)
        },
        onError: (error) => {
          logger.error('Error adding comment', { error })
          toast.error(
            t({ id: 'common.failedToAddComment', defaultMessage: 'Failed to add comment' })
          )
        },
      }
    )
  }

  const userOsmId = user?.osmProfile?.id

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-4 flex items-center justify-end gap-2">
        <Checkbox
          id={showTaskCommentsId}
          checked={showTaskComments}
          onCheckedChange={(checked) => setShowTaskComments(checked === true)}
        />
        <label htmlFor={showTaskCommentsId} className="cursor-pointer text-fg-muted text-sm">
          {t({
            id: 'browsedChallengePage.challengeModals.comments.showTaskComments',
            defaultMessage: 'Show task comments',
          })}
        </label>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-4 pr-4">
          {isPending ? (
            <div className="flex justify-center py-6">
              <Spinner />
            </div>
          ) : isError ? (
            <p className="py-6 text-center text-danger text-sm">
              {t({
                id: 'browsedChallengePage.challengeModals.comments.loadFailed',
                defaultMessage: "Couldn't load the comments.",
              })}
            </p>
          ) : comments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <MessageSquare className="mb-2 size-8 text-fg-subtle" />
              <p className="text-fg-muted text-sm">
                {t({
                  id: 'browsedChallengePage.challengeModals.comments.empty',
                  defaultMessage: 'No comments',
                })}
              </p>
            </div>
          ) : (
            comments.map((comment) => {
              const isUser = comment.user !== null && comment.user.osm_id === userOsmId
              const isOwner = comment.user !== null && comment.user.osm_id === ownerId

              return (
                <div
                  // challenge and task comments are numbered separately
                  key={`${comment.task_id ?? 'challenge'}-${comment.id}`}
                  className={cn(
                    'flex min-w-0 flex-col gap-2 rounded-lg p-3',
                    isUser ? 'ml-12 bg-accent/10' : 'mr-12 bg-muted'
                  )}
                >
                  <div className="flex items-center gap-2">
                    {comment.user ? (
                      <OsmUserLink
                        username={comment.user.name}
                        className="font-semibold text-link text-sm hover:underline"
                      />
                    ) : (
                      <span className="font-semibold text-fg-muted text-sm">
                        {t({
                          id: 'browsedChallengePage.challengeModals.comments.unknownUser',
                          defaultMessage: 'Unknown mapper',
                        })}
                      </span>
                    )}
                    {isOwner && (
                      <span className="rounded bg-highlight/10 px-2 py-0.5 font-medium text-highlight text-xs">
                        {t({
                          id: 'browsedChallengePage.challengeModals.comments.owner',
                          defaultMessage: 'Owner',
                        })}
                      </span>
                    )}
                    {comment.task_id && (
                      <Link
                        to="/tasks/$taskId"
                        params={{ taskId: String(comment.task_id) }}
                        className="text-fg-muted text-xs hover:underline"
                      >
                        {t(
                          {
                            id: 'browsedChallengePage.challengeModals.comments.reTask',
                            defaultMessage: 'Re: Task {taskId}',
                          },
                          { taskId: comment.task_id }
                        )}
                      </Link>
                    )}
                  </div>

                  {comment.comment === null ? (
                    <p className="text-fg-muted text-sm italic">
                      {t({
                        id: 'browsedChallengePage.challengeModals.comments.deleted',
                        defaultMessage: 'Comment deleted',
                      })}
                    </p>
                  ) : (
                    <MarkdownContent autoLink={false}>{comment.comment}</MarkdownContent>
                  )}

                  <div className="text-fg-muted text-xs">
                    {formatDateTime(new Date(comment.created_at), locale)}
                  </div>
                </div>
              )
            })
          )}
          {hasNextPage && (
            <div className="flex justify-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
              >
                {t({
                  id: 'browsedChallengePage.challengeModals.comments.showMore',
                  defaultMessage: 'Show more',
                  description: 'Loads the next, newer page of comments',
                })}
              </Button>
            </div>
          )}
          <div ref={commentsEndRef} />
        </div>
      </ScrollArea>

      {user ? (
        <form onSubmit={handleSubmit} className="mt-4 border-line border-t pt-4">
          <div className="flex gap-2">
            <Textarea
              ref={textareaRef}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={t({ id: 'common.addAComment', defaultMessage: 'Add a comment...' })}
              rows={3}
              className="flex-1 resize-none whitespace-pre-wrap break-words"
              style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
              maxLength={5000}
            />
            <Button
              type="submit"
              disabled={!commentText.trim() || addCommentMutation.isPending}
              className="self-end"
            >
              <Send className="size-4" />
              {addCommentMutation.isPending
                ? t({
                    id: 'browsedChallengePage.challengeModals.comments.sending',
                    defaultMessage: 'Sending...',
                  })
                : t({
                    id: 'browsedChallengePage.challengeModals.comments.send',
                    defaultMessage: 'Send',
                  })}
            </Button>
          </div>
          <p className="mt-1 text-fg-muted text-xs">
            {t(
              {
                id: 'browsedChallengePage.challengeModals.comments.characterCount',
                defaultMessage:
                  '{max, plural, one {{count, number}/# character} other {{count, number}/# characters}}',
              },
              { count: commentText.length, max: 5000 }
            )}
          </p>
        </form>
      ) : (
        <div className="mt-4 rounded-lg border border-line bg-inset p-4 text-center text-fg-muted text-sm">
          {t({
            id: 'browsedChallengePage.challengeModals.comments.signInRequired',
            defaultMessage: 'Please sign in to add comments',
          })}
        </div>
      )}
    </div>
  )
}
