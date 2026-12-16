import { Check, Copy } from 'lucide-react'
import { MarkdownContent } from '@/components/shared/MarkdownContent'
import { ShortCodeLink } from '@/components/shared/ShortCodeLink'
import { getOsmServerUrl } from '@/components/TaskInfoPanel/taskUtils/osmUtils'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { useJosmShortCodes } from '@/hooks/useJosmShortCodes'
import { useIntl } from '@/i18n'
import {
  type InstructionToken,
  type OsmElementsToken,
  tokenizeInstructions,
} from '@/lib/shortCodes'

const CopyableText = ({ text }: { text: string }) => {
  const { t } = useIntl()
  const { copy, isCopied } = useCopyToClipboard()

  return (
    <span className="inline-flex items-center gap-1">
      <span>{text}</span>
      <button
        type="button"
        onClick={() => copy(text)}
        className="rounded p-0.5 text-fg-muted hover:text-fg"
        aria-label={t(
          {
            id: 'taskInfoPanel.instructions.copy',
            defaultMessage: 'Copy "{text}" to the clipboard',
          },
          { text }
        )}
      >
        {isCopied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </button>
    </span>
  )
}

const externalLinkClass = 'text-link hover:underline'

const OsmElements = ({ elements }: { elements: OsmElementsToken['elements'] }) => {
  const josm = useJosmShortCodes()

  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {elements.map((element, i) => (
        <span key={`${element.type}-${element.id}`}>
          {i > 0 && ', '}
          <a
            href={`${getOsmServerUrl()}/${element.type}/${element.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className={externalLinkClass}
            onClick={(event) => {
              if (!josm) return
              event.preventDefault()
              josm.loadElements(elements)
            }}
          >
            {element.type} {element.id}
          </a>
        </span>
      ))}
    </span>
  )
}

const ViewportLink = ({ zoom, lat, lon }: { zoom: string; lat: string; lon: string }) => (
  <ShortCodeLink
    href={`${getOsmServerUrl()}/#map=${zoom}/${lat}/${lon}`}
    target="_blank"
    rel="noopener noreferrer"
    className={externalLinkClass}
  >
    {lat}, {lon}
  </ShortCodeLink>
)

const renderToken = (token: InstructionToken, key: number) => {
  switch (token.kind) {
    case 'copyable':
      return <CopyableText key={key} text={token.text} />
    case 'osmElements':
      return <OsmElements key={key} elements={token.elements} />
    case 'viewport':
      return <ViewportLink key={key} zoom={token.zoom} lat={token.lat} lon={token.lon} />
    default:
      return <MarkdownContent key={key}>{token.text}</MarkdownContent>
  }
}

/**
 * Task instructions with the challenge's embedded short codes expanded: values
 * the mapper can copy, and links to OSM elements and map views. Text between
 * the codes renders as Markdown exactly as it does without them.
 */
export const TemplatedInstructions = ({ instructions }: { instructions: string }) => (
  <>{tokenizeInstructions(instructions).map((token, i) => renderToken(token, i))}</>
)
