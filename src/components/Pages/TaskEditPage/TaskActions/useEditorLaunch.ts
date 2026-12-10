import { useQuery, useQueryClient } from '@tanstack/react-query'
import bbox from '@turf/bbox'
import { useCallback, useRef } from 'react'
import { toast } from 'sonner'
import { tasksOptions } from '@/api/task'
import { attachmentDataUrl, changeFileUrl } from '@/api/urls'
import { imageryCatalogOptions } from '@/components/Map/imagery'
import { useEditorContext } from '@/components/Pages/TaskEditPage/contexts/EditorContext'
import { useOptionalTaskEditMapContext } from '@/components/Pages/TaskEditPage/TaskMap/TaskEditMapContext'
import {
  formatOsmEntities,
  parseOsmFeaturesFromTask,
} from '@/components/TaskInfoPanel/taskUtils/osmUtils'
import { useAuthContext } from '@/contexts/AuthContext'
import { josmNoResponseMessage } from '@/hooks/useJosmShortCodes'
import { useIntl } from '@/i18n'
import { buildChangesetComment } from '@/lib/changesetComment'
import {
  CHANGE_FILE_EDITORS,
  isChangeFileTask,
  isTagFixTask,
  josmChangeFileImportUrl,
} from '@/lib/cooperativeWork'
import { editorBackground, josmImageryCommand, josmNeedsCatalog } from '@/lib/editorImagery'
import { EDITOR, EDITOR_NAMES, preferredEditor } from '@/lib/editors'
import { openEditorWindow } from '@/lib/editorWindow'
import { JOSM_HOST, sendJosmCommands } from '@/lib/josmRemoteControl'
import { logger } from '@/lib/logger'
import { josmImportUrl, referenceLayers } from '@/lib/taskAttachments'
import type { Bbox2D } from '@/types/Map'
import type { Task } from '@/types/Task'
import { useChallengeContext } from '../contexts/ChallengeContext'
import { useTaskBundleContext } from '../contexts/TaskBundleContext'
import { useEditorImagery } from '../useEditorImagery'

const idEditorUrl = window.env.VITE_ID_EDITOR_SERVER_URL || 'https://www.openstreetmap.org/edit'
const rapidEditorUrl = window.env.VITE_RAPID_EDITOR_SERVER_URL || 'https://rapideditor.org/edit'
const level0EditorUrl =
  window.env.VITE_LEVEL0_EDITOR_SERVER_URL || 'https://level0.osmz.ru/index.php'

/**
 * Build a [west, south, east, north] bbox covering all the given tasks' geometries.
 */
const computeBboxForTasks = (tasks: Task[]): Bbox2D => {
  const features = tasks.flatMap((t) => t.geometries.features)
  return bbox({ type: 'FeatureCollection', features }) as Bbox2D
}

const bboxCenter = ([west, south, east, north]: Bbox2D): [number, number] => [
  (west + east) / 2,
  (south + north) / 2,
]

const DEFAULT_EDITOR_ZOOM = 18

/**
 * Opening a task in an external editor, shared by the editor button and the
 * editor keyboard shortcuts so a key and a click do exactly the same thing.
 */
export const useEditorLaunch = (task: Task) => {
  const { t } = useIntl()
  const { user } = useAuthContext()
  const { challenge } = useChallengeContext()
  const { activeBundle } = useTaskBundleContext()
  const bundledTaskIds = (activeBundle?.taskIds ?? []).filter((id) => id !== task.id)
  const { data: bundledTasks } = useQuery(tasksOptions(bundledTaskIds))
  const { openIdEditor } = useEditorContext()
  const queryClient = useQueryClient()
  const currentEditorImagery = useEditorImagery()
  const taskMap = useOptionalTaskEditMapContext()
  const taskMapRef = useRef(taskMap)
  taskMapRef.current = taskMap
  const isTagFix = isTagFixTask(task)
  const isChangeFile = isChangeFileTask(task)

  const defaultEditor = preferredEditor(user?.settings?.defaultEditor)

  const openEditor = useCallback(
    (editorValue: number) => {
      try {
        const tasks: Task[] = [task, ...(bundledTasks ?? [])]
        const mapView = taskMapRef.current?.mapLoaded ? taskMapRef.current : null
        const taskBounds =
          mapView && tasks.length === 1 ? mapView.mapBounds : computeBboxForTasks(tasks)
        const [lng, lat] =
          mapView || tasks.length > 1 ? bboxCenter(taskBounds) : task.location.coordinates
        const zoom = mapView ? mapView.mapZoom + 1 : DEFAULT_EDITOR_ZOOM
        const mapHash = `map=${zoom.toFixed(2)}/${lat.toFixed(5)}/${lng.toFixed(5)}`
        const imagery = currentEditorImagery()

        const checkinComment = buildChangesetComment(challenge, task)
        const checkinSource = challenge.changeset_source ?? ''
        const layerName = activeBundle
          ? `MR Bundle ${task.id} (${tasks.length} tasks)`
          : `MR Task ${task.id}`

        let editorUrl = ''
        let josmCommands: string[] = []

        switch (editorValue) {
          case EDITOR.id: {
            // External iD goes through OSM.org's /edit wrapper, which only
            // understands the legacy per-type query params: node=ID, way=ID,
            // relation=ID. The hash is forwarded to the iD iframe untouched, so
            // map/comment/source ride along there.
            const selectionParts: string[] = []
            for (const t of tasks) {
              for (const f of parseOsmFeaturesFromTask(t)) {
                selectionParts.push(`${f.type}=${f.id}`)
              }
            }
            const hashParts = [mapHash]
            if (checkinComment) hashParts.push(`comment=${encodeURIComponent(checkinComment)}`)
            if (checkinSource) hashParts.push(`source=${encodeURIComponent(checkinSource)}`)
            if (imagery)
              hashParts.push(`background=${encodeURIComponent(editorBackground(imagery))}`)
            const query = selectionParts.length ? `&${selectionParts.join('&')}` : ''
            editorUrl = `${idEditorUrl}?editor=id${query}#${hashParts.join('&')}`
            break
          }

          case EDITOR.josm:
          case EDITOR.josmLayer: {
            const bounds = taskBounds
            if (!bounds) {
              toast.error(
                t({
                  id: 'taskEditPage.taskActions.editorButton.noBounds',
                  defaultMessage: 'Task bounds not available',
                })
              )
              return
            }
            const [west, south, east, north] = bounds
            const selection = formatOsmEntities(tasks, { abbreviated: false })
            const changesInOwnLayer = editorValue === EDITOR.josmLayer
            const dataLayerName = !isChangeFile
              ? layerName
              : changesInOwnLayer
                ? `${layerName} OSM Data`
                : `${layerName} Changes`
            const parts = [
              `left=${west}`,
              `right=${east}`,
              `top=${north}`,
              `bottom=${south}`,
              `new_layer=${changesInOwnLayer ? 'true' : 'false'}`,
              `layer_name=${encodeURIComponent(dataLayerName)}`,
              `changeset_comment=${encodeURIComponent(checkinComment)}`,
              `changeset_source=${encodeURIComponent(checkinSource)}`,
            ]
            if (selection) parts.push(`select=${selection}`)
            josmCommands = [
              `${JOSM_HOST}load_and_zoom?${parts.join('&')}`,
              ...(isChangeFile
                ? tasks.map((t) =>
                    josmChangeFileImportUrl(JOSM_HOST, t.id, changeFileUrl(t.id), changesInOwnLayer)
                  )
                : []),
              ...tasks.flatMap((t) =>
                referenceLayers(t).map((attachment) =>
                  josmImportUrl(JOSM_HOST, t.id, attachment, attachmentDataUrl(t.id, attachment))
                )
              ),
            ]
            break
          }

          case EDITOR.josmFeatures: {
            // load_object: select & download the specific OSM elements
            const selection = formatOsmEntities(tasks, { abbreviated: false })
            if (!selection) {
              toast.error(
                t({
                  id: 'taskEditPage.taskActions.editorButton.noOsmFeatures',
                  defaultMessage: 'Task has no OSM feature IDs to load',
                })
              )
              return
            }
            const [west, south, east, north] = taskBounds
            const boundsParams = `left=${west}&right=${east}&top=${north}&bottom=${south}`
            const parts = [
              boundsParams,
              'new_layer=true',
              `layer_name=${encodeURIComponent(layerName)}`,
              `changeset_comment=${encodeURIComponent(checkinComment)}`,
              `changeset_source=${encodeURIComponent(checkinSource)}`,
              `objects=${selection}`,
            ]
            josmCommands = [
              `${JOSM_HOST}load_object?${parts.join('&')}`,
              `${JOSM_HOST}zoom?${boundsParams}`,
            ]
            break
          }

          case EDITOR.level0: {
            const selection = formatOsmEntities(tasks, { abbreviated: true })
            const parts = [`center=${lat},${lng}`]
            if (checkinComment) parts.push(`comment=${encodeURIComponent(checkinComment)}`)
            if (selection) parts.push(`url=${selection}`)
            editorUrl = `${level0EditorUrl}?${parts.join('&')}`
            break
          }

          case EDITOR.rapid: {
            // External Rapid editor. Build the hash by hand: URLSearchParams
            // percent-encodes the slashes in `map=zoom/lat/lng`, which Rapid
            // can't parse — so it would silently ignore the map and selection.
            const selection = formatOsmEntities(tasks, { abbreviated: true })
            const parts: string[] = []
            if (selection) parts.push(`id=${selection}`)
            if (checkinComment) parts.push(`comment=${encodeURIComponent(checkinComment)}`)
            if (checkinSource) parts.push(`source=${encodeURIComponent(checkinSource)}`)
            if (imagery) parts.push(`background=${encodeURIComponent(editorBackground(imagery))}`)
            parts.push(mapHash)
            editorUrl = `${rapidEditorUrl}#${parts.join('&')}`
            break
          }

          default: {
            const selection = formatOsmEntities(tasks, { abbreviated: true })
            const query = selection ? `&id=${selection}` : ''
            editorUrl = `${idEditorUrl}?editor=id${query}#${mapHash}`
          }
        }

        const editorName = EDITOR_NAMES[editorValue] ?? EDITOR_NAMES[EDITOR.id]
        const notifyOpened = () =>
          toast.success(
            t(
              {
                id: 'taskEditPage.taskActions.editorButton.openingTaskIn',
                defaultMessage: 'Opening task in {editor}',
              },
              { editor: editorName }
            )
          )

        if (josmCommands.length > 0) {
          const toastId = toast.loading(
            t(
              {
                id: 'taskEditPage.taskActions.editorButton.sendingTaskTo',
                defaultMessage: 'Sending task to {editor}...',
              },
              { editor: editorName }
            )
          )
          const withImagery = async () => {
            if (!imagery) return josmCommands
            const catalog = josmNeedsCatalog(imagery)
              ? await queryClient.fetchQuery(imageryCatalogOptions())
              : []
            const command = josmImageryCommand(JOSM_HOST, imagery, catalog)
            return command ? [...josmCommands, command] : josmCommands
          }
          void withImagery()
            .then(sendJosmCommands)
            .then((opened) => {
              if (opened) {
                toast.success(
                  t({
                    id: 'taskEditPage.taskActions.editorButton.checkJosm',
                    defaultMessage: 'Task sent to JOSM. Check your JOSM editor.',
                  }),
                  { id: toastId }
                )
              } else {
                toast.error(t(josmNoResponseMessage), { id: toastId })
              }
            })
            .catch((error) => {
              logger.error('Error sending the task to JOSM', { error })
              toast.error(
                t({
                  id: 'taskEditPage.taskActions.editorButton.openFailed',
                  defaultMessage: 'Failed to open editor',
                }),
                { id: toastId }
              )
            })
        } else if (editorUrl) {
          openEditorWindow(editorUrl)
          notifyOpened()
        }
      } catch (error) {
        logger.error('Error opening editor', { error })
        toast.error(
          t({
            id: 'taskEditPage.taskActions.editorButton.openFailed',
            defaultMessage: 'Failed to open editor',
          })
        )
      }
    },
    [
      task,
      bundledTasks,
      challenge,
      activeBundle,
      isChangeFile,
      t,
      queryClient,
      currentEditorImagery,
    ]
  )

  const unavailableReason = useCallback(
    (editorValue: number): string | undefined =>
      isChangeFile && !CHANGE_FILE_EDITORS.includes(editorValue)
        ? t({
            id: 'taskEditPage.taskActions.editorButton.changeFileJosmOnly',
            defaultMessage: "This task's changes can only be opened in JOSM",
          })
        : undefined,
    [isChangeFile, t]
  )

  const primaryEditor = unavailableReason(defaultEditor) ? CHANGE_FILE_EDITORS[0] : defaultEditor

  const openDefaultEditor = useCallback(() => {
    // A tag-fix challenge proposes tag changes that MapRoulette can only apply
    // for the mapper inside the embedded iD editor, so those tasks open there
    // whatever the mapper's usual editor is. Picking an editor explicitly still
    // does what it says.
    if (isTagFix) {
      openIdEditor()
      return
    }
    openEditor(primaryEditor)
  }, [isTagFix, openIdEditor, openEditor, primaryEditor])

  return {
    openEditor,
    openDefaultEditor,
    defaultEditor,
    primaryEditor,
    isTagFix,
    unavailableReason,
  }
}
