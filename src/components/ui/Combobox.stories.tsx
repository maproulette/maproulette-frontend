import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxFooter,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPanel,
  ComboboxTrigger,
} from './Combobox'

const meta: Meta<typeof Combobox> = {
  component: Combobox,
  title: 'Inputs/Combobox',
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof Combobox>

const LAYERS = [
  'Bing Maps Aerial',
  'Esri World Imagery',
  'Esri World Imagery (Clarity) Beta',
  'King County Orthoimagery (2025)',
  'King County Orthoimagery (2023)',
  'Mapbox Satellite',
  'NOAA NGS West Coast Imagery (2023)',
  'USGS Imagery',
]

const Example = ({ defaultOpen }: { defaultOpen?: boolean }) => {
  const [open, setOpen] = useState(defaultOpen ?? false)
  const [value, setValue] = useState('Esri World Imagery')
  const [query, setQuery] = useState('')
  const matches = LAYERS.filter((l) => l.toLowerCase().includes(query.toLowerCase()))
  return (
    <div className="w-80">
      <Combobox
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) setQuery('')
        }}
      >
        <ComboboxTrigger aria-label="Imagery">{value}</ComboboxTrigger>
        <ComboboxContent aria-label="Choose imagery">
          <ComboboxInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search imagery"
          />
          <ComboboxList aria-label="Imagery">
            {matches.map((layer) => (
              <ComboboxItem
                key={layer}
                selected={layer === value}
                onSelect={() => {
                  setValue(layer)
                  setOpen(false)
                }}
              >
                {layer}
              </ComboboxItem>
            ))}
          </ComboboxList>
          {matches.length === 0 && <ComboboxEmpty>No matches</ComboboxEmpty>}
          <ComboboxFooter>{matches.length} layers</ComboboxFooter>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}

export const Default: Story = { render: () => <Example /> }

export const Open: Story = { render: () => <Example defaultOpen /> }

const PanelExample = () => {
  const [value, setValue] = useState('Esri World Imagery')
  const [query, setQuery] = useState('')
  const matches = LAYERS.filter((l) => l.toLowerCase().includes(query.toLowerCase()))
  return (
    <ComboboxPanel className="w-80 rounded-lg border border-line">
      <ComboboxInput
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search imagery"
      />
      <ComboboxList aria-label="Imagery">
        {matches.map((layer) => (
          <ComboboxItem key={layer} selected={layer === value} onSelect={() => setValue(layer)}>
            {layer}
          </ComboboxItem>
        ))}
      </ComboboxList>
      {matches.length === 0 && <ComboboxEmpty>No matches</ComboboxEmpty>}
    </ComboboxPanel>
  )
}

export const Panel: Story = { render: () => <PanelExample /> }
