import { MarkdownContent } from '@/components/shared/MarkdownContent'

interface InstructionPanelProps {
  taskInstruction?: string
  properties: Record<string, unknown>
}

export const InstructionPanel = ({ taskInstruction, properties }: InstructionPanelProps) => {
  if (!taskInstruction) return null

  return (
    <div>
      <MarkdownContent properties={properties}>{taskInstruction}</MarkdownContent>
    </div>
  )
}
