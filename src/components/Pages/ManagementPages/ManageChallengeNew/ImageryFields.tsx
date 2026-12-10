import { useQuery } from '@tanstack/react-query'
import turfBbox from '@turf/bbox'
import { type ReactNode, useId, useMemo, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import type { ChallengeV3 } from '@/api/challenge'
import { imageryCatalogOptions, pickableLayers, searchLayers } from '@/components/Map/imagery'
import { DocsLink } from '@/components/shared/DocsLink'
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from '@/components/ui/Combobox'
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/Form'
import { FormSection } from '@/components/ui/FormSection'
import { Input } from '@/components/ui/Input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/RadioGroup'
import { Spinner } from '@/components/ui/Spinner'
import type { NewChallengeTasks } from '@/contexts/ChallengeFormContext'
import { useIntl } from '@/i18n'
import type { Bbox2D } from '@/types/Map'
import { ChallengePreviewMap } from './ChallengePreviewMap'
import type { ChallengeFormValues } from './challengeFormSchema'

/** The box around the challenge's tasks, which decides what imagery is offered. */
const tasksArea = (challenge?: ChallengeV3, newTasks?: NewChallengeTasks | null): Bbox2D | null => {
  if (challenge) return challenge.bbox?.length === 4 ? (challenge.bbox as Bbox2D) : null
  if (!newTasks) return null
  const features = newTasks.kind === 'overpass' ? newTasks.tasks : newTasks.features
  if (features.length === 0) return null
  const [west, south, east, north] = turfBbox({ type: 'FeatureCollection', features })
  return [west, south, east, north]
}

const IndexPicker = ({ area }: { area: Bbox2D | null }) => {
  const { t } = useIntl()
  const form = useFormContext<ChallengeFormValues>()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const { data: catalog, isPending, isError } = useQuery(imageryCatalogOptions())
  const searching = query.trim() !== ''
  const covering = useMemo(() => (catalog ? pickableLayers(catalog, area) : []), [catalog, area])
  const layers = useMemo(() => searchLayers(covering, query), [covering, query])

  if (isError) {
    return (
      <p className="text-danger text-sm">
        {t({
          id: 'manageChallengeNew.imagery.catalogFailed',
          defaultMessage: "Couldn't load the imagery index.",
        })}
      </p>
    )
  }

  return (
    <FormField
      control={form.control}
      name="imageryId"
      render={({ field }) => {
        const layer = catalog?.find((l) => l.id === field.value)
        const unavailable = !!field.value && !covering.some((l) => l.id === field.value)
        const note = unavailable
          ? t({
              id: 'manageChallengeNew.imagery.unavailable',
              defaultMessage: 'unavailable',
              description: "After the name of a stored imagery layer that can't be picked now",
            })
          : undefined
        const pinned = unavailable && !searching
        const pick = (id: string) => {
          field.onChange(id)
          setOpen(false)
          setQuery('')
        }
        return (
          <FormItem>
            <Combobox
              open={open && !!catalog}
              onOpenChange={(next) => {
                setOpen(next)
                if (!next) setQuery('')
              }}
            >
              <FormControl>
                <ComboboxTrigger
                  ref={field.ref}
                  disabled={isPending}
                  title={layer?.name ?? field.value}
                  aria-label={t({
                    id: 'manageChallengeNew.imagery.layerLabel',
                    defaultMessage: 'Imagery layer',
                  })}
                >
                  {isPending ? (
                    <Spinner className="text-fg-subtle" />
                  ) : field.value ? (
                    <span className="truncate">
                      {layer?.name ?? field.value}
                      {note && <span className="text-fg-muted"> · {note}</span>}
                    </span>
                  ) : (
                    <span className="text-fg-muted">
                      {t({
                        id: 'manageChallengeNew.imagery.layerPlaceholder',
                        defaultMessage: 'Choose a layer',
                      })}
                    </span>
                  )}
                </ComboboxTrigger>
              </FormControl>
              <ComboboxContent>
                <ComboboxInput
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t(
                    {
                      id: 'manageChallengeNew.imagery.searchPlaceholder',
                      defaultMessage: 'Search {count, plural, one {# layer} other {# layers}}',
                    },
                    { count: covering.length }
                  )}
                />
                <ComboboxList
                  aria-label={t({
                    id: 'manageChallengeNew.imagery.listLabel',
                    defaultMessage: 'Imagery layers',
                  })}
                >
                  {pinned && (
                    <ComboboxItem selected onSelect={() => pick(field.value)}>
                      {layer?.name ?? field.value}
                      {note && <span className="text-fg-muted"> · {note}</span>}
                    </ComboboxItem>
                  )}
                  {layers.map((l) => (
                    <ComboboxItem
                      key={l.id}
                      selected={l.id === field.value}
                      onSelect={() => pick(l.id)}
                    >
                      {l.name}
                    </ComboboxItem>
                  ))}
                </ComboboxList>
                {searching && layers.length === 0 && (
                  <ComboboxEmpty>
                    {t({
                      id: 'manageChallengeNew.imagery.noMatches',
                      defaultMessage: 'No layers match.',
                    })}
                  </ComboboxEmpty>
                )}
              </ComboboxContent>
            </Combobox>
            <FormMessage />
          </FormItem>
        )
      }}
    />
  )
}

const SourceOption = ({
  value,
  label,
  children,
}: {
  value: ChallengeFormValues['imagerySource']
  label: string
  children?: ReactNode
}) => {
  const id = useId()
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2.5">
        <RadioGroupItem value={value} id={id} />
        <label htmlFor={id} className="cursor-pointer text-fg text-sm">
          {label}
        </label>
      </div>
      {/* lines up with the label: the radio's 16px plus the 10px gap */}
      {children && <div className="pl-6.5">{children}</div>}
    </div>
  )
}

/** The imagery the author recommends for checking tasks against, shown on the task map. */
export const ImageryFields = ({
  challenge,
  newTasks,
}: {
  challenge?: ChallengeV3
  newTasks?: NewChallengeTasks | null
}) => {
  const form = useFormContext<ChallengeFormValues>()
  const { t } = useIntl()
  const source = form.watch('imagerySource')
  const area = useMemo(() => tasksArea(challenge, newTasks), [challenge, newTasks])

  return (
    <FormSection
      title={t({ id: 'manageChallengeNew.imagery.title', defaultMessage: 'Imagery' })}
      description={t(
        {
          id: 'manageChallengeNew.imagery.description',
          defaultMessage:
            'Imagery that is shown by default on the task map and in editors. <docs>About challenge imagery</docs>',
        },
        {
          docs: (chunks) => (
            <DocsLink page="settingBasemapForChallenge" icon={null}>
              {chunks}
            </DocsLink>
          ),
        }
      )}
    >
      <FormField
        control={form.control}
        name="imagerySource"
        render={({ field }) => (
          <FormItem>
            <FormControl>
              <RadioGroup
                value={field.value}
                onValueChange={field.onChange}
                aria-label={t({
                  id: 'manageChallengeNew.imagery.sourceLabel',
                  defaultMessage: 'Imagery source',
                })}
                className="gap-3"
              >
                <SourceOption
                  value="none"
                  label={t({
                    id: 'manageChallengeNew.imagery.none',
                    defaultMessage: 'None',
                    description: 'Imagery source: no imagery set for the challenge',
                  })}
                />
                <SourceOption
                  value="index"
                  label={t({
                    id: 'manageChallengeNew.imagery.index',
                    defaultMessage: 'Pick from the imagery index',
                  })}
                >
                  {source === 'index' && <IndexPicker area={area} />}
                </SourceOption>
                <SourceOption
                  value="custom"
                  label={t({
                    id: 'manageChallengeNew.imagery.custom',
                    defaultMessage: 'Use a custom tile URL',
                  })}
                >
                  {source === 'custom' && <CustomUrlField />}
                </SourceOption>
              </RadioGroup>
            </FormControl>
          </FormItem>
        )}
      />
      <ChallengePreviewMap challenge={challenge} newTasks={newTasks} area={area} />
    </FormSection>
  )
}

const CustomUrlField = () => {
  const { t } = useIntl()
  const form = useFormContext<ChallengeFormValues>()
  return (
    <FormField
      control={form.control}
      name="imageryUrl"
      render={({ field }) => (
        <FormItem>
          <FormControl>
            <Input
              placeholder="https://tiles.example.com/{z}/{x}/{y}.png"
              aria-label={t({
                id: 'manageChallengeNew.imagery.urlLabel',
                defaultMessage: 'Tile URL',
              })}
              {...field}
            />
          </FormControl>
          <FormDescription>
            {t({
              id: 'manageChallengeNew.imagery.urlDescription',
              defaultMessage: "Use '{z}', '{x}' and '{y}' for tiles, or '{bbox}' for WMS.",
            })}
          </FormDescription>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
