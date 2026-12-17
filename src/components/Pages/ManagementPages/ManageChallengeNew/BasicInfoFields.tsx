import { useFormContext } from 'react-hook-form'
import { DocsLink } from '@/components/shared/DocsLink'
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/Form'
import { Input } from '@/components/ui/Input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { useIntl } from '@/i18n'
import type { ChallengeFormValues } from './challengeFormSchema'

interface BasicInfoFieldsProps {
  namePlaceholder: string
}

// The core identifying fields shared by both create and edit — name,
// description, instructions and difficulty.
export const BasicInfoFields = ({ namePlaceholder }: BasicInfoFieldsProps) => {
  const form = useFormContext<ChallengeFormValues>()
  const { t } = useIntl()

  return (
    <>
      <FormField
        control={form.control}
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t({ id: 'common.name', defaultMessage: 'Name' })}</FormLabel>
            <FormControl>
              <Input placeholder={namePlaceholder} {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="description"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t({ id: 'common.description', defaultMessage: 'Description' })}</FormLabel>
            <FormControl>
              <Textarea
                placeholder={t({
                  id: 'manageChallengeNew.challengeForm.descriptionPlaceholder',
                  defaultMessage: 'Describe what this challenge is about...',
                })}
                className="min-h-32 resize-none"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="instruction"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              {t({ id: 'common.instructions', defaultMessage: 'Instructions' })}
            </FormLabel>
            <FormControl>
              <Textarea
                placeholder={t({
                  id: 'manageChallengeNew.challengeForm.instructionsPlaceholder',
                  defaultMessage: 'Instructions for completing tasks...',
                })}
                className="min-h-32 resize-none"
                {...field}
              />
            </FormControl>
            <FormDescription>
              {t(
                {
                  id: 'manageChallengeNew.challengeForm.instructionsDescription',
                  defaultMessage:
                    'Shown to mappers with every task. Instructions support <markdown>Markdown</markdown> and <mustache>mustache tag replacement</mustache> so each task can show details from its own feature properties.',
                },
                {
                  markdown: (chunks) => (
                    <DocsLink page="writingInstructions" icon={null}>
                      {chunks}
                    </DocsLink>
                  ),
                  mustache: (chunks) => (
                    <DocsLink page="writingInstructions" icon={null}>
                      {chunks}
                    </DocsLink>
                  ),
                }
              )}
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="difficulty"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t({ id: 'common.difficulty', defaultMessage: 'Difficulty' })}</FormLabel>
            <Select
              onValueChange={(value) => field.onChange(Number(value))}
              value={field.value?.toString()}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue
                    placeholder={t({
                      id: 'manageChallengeNew.challengeForm.difficultyPlaceholder',
                      defaultMessage: 'Select difficulty',
                    })}
                  />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="1">
                  {t({ id: 'common.easy', defaultMessage: 'Easy' })}
                </SelectItem>
                <SelectItem value="2">
                  {t({ id: 'common.normal', defaultMessage: 'Normal' })}
                </SelectItem>
                <SelectItem value="3">
                  {t({ id: 'common.expert', defaultMessage: 'Expert' })}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  )
}
