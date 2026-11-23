import type { Feature } from 'geojson'
import { Popup } from 'react-map-gl/maplibre'
import { getOsmServerUrl } from '@/components/TaskInfoPanel/taskUtils/osmUtils'
import { useIntl } from '@/i18n'

const OSM_ELEMENT = /^(node|way|relation)\/\d+$/

export const FeaturePopup = ({
  feature,
  lngLat,
  onClose,
}: {
  feature: Feature
  lngLat: [number, number]
  onClose: () => void
}) => {
  const { t } = useIntl()
  const id = feature.id == null ? null : String(feature.id)
  const properties = Object.entries(feature.properties ?? {})

  return (
    <Popup
      longitude={lngLat[0]}
      latitude={lngLat[1]}
      offset={10}
      closeButton={false}
      closeOnClick={false}
      maxWidth="none"
      // The map controls are z-10
      className="task-picker-popup z-20"
      onClose={onClose}
    >
      <div className="w-72 overflow-hidden rounded-xl border border-line bg-popover font-sans text-sm shadow-lg">
        <div className="flex items-center gap-2 border-line border-b px-3 py-2">
          {id && OSM_ELEMENT.test(id) ? (
            <a
              href={`${getOsmServerUrl()}/${id}`}
              target="_blank"
              rel="noreferrer"
              className="link font-mono font-semibold text-xs"
            >
              {id}
            </a>
          ) : (
            <span className="truncate font-mono font-semibold text-xs">{id}</span>
          )}
          <span className="ml-auto text-fg-muted text-xs">{feature.geometry?.type}</span>
        </div>
        {properties.length === 0 ? (
          <p className="px-3 py-2 text-fg-muted text-xs">
            {t({ id: 'map.featurePopup.noProperties', defaultMessage: 'No properties' })}
          </p>
        ) : (
          <dl className="grid max-h-60 grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 overflow-y-auto overscroll-contain px-3 py-2 font-mono text-xs">
            {properties.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-fg-muted">{k}</dt>
                <dd className="break-all">{typeof v === 'string' ? v : JSON.stringify(v)}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </Popup>
  )
}
