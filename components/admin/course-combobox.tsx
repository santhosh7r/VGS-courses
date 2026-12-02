'use client'

import { useState } from 'react'
import { Check, ChevronsUpDown, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'

export interface CourseOption {
  id: string
  title: string
}

type Props = {
  courses: CourseOption[]
  placeholder?: string
  id?: string
  className?: string
} & (
  | { multiple: true; value: string[]; onChange: (ids: string[]) => void; emptyLabel?: never }
  | {
      multiple?: false
      value: string
      onChange: (id: string) => void
      /** Optional "none" choice for single select (e.g. "Assign later"). */
      emptyLabel?: string
    }
)

/**
 * Searchable course picker (single or multi select). Scales to hundreds of
 * courses: type to filter, Enter/click to toggle. Selected courses in multi
 * mode show as removable chips under the trigger.
 *
 * The popover is `modal` so it scrolls correctly when used inside a Dialog.
 */
export default function CourseCombobox(props: Props) {
  const { courses, placeholder = 'Search courses…', id, className } = props
  const [open, setOpen] = useState(false)

  const selectedIds = props.multiple ? props.value : props.value ? [props.value] : []
  const titleOf = (cid: string) => courses.find((c) => c.id === cid)?.title ?? 'Unknown course'

  const toggle = (cid: string) => {
    if (props.multiple) {
      props.onChange(
        props.value.includes(cid) ? props.value.filter((v) => v !== cid) : [...props.value, cid],
      )
    } else {
      props.onChange(cid)
      setOpen(false)
    }
  }

  const triggerLabel = props.multiple
    ? props.value.length === 0
      ? 'Select courses'
      : `${props.value.length} course${props.value.length === 1 ? '' : 's'} selected`
    : props.value
      ? titleOf(props.value)
      : (props.emptyLabel ?? 'Select a course')

  return (
    <div className={cn('space-y-2', className)}>
      <Popover open={open} onOpenChange={setOpen} modal>
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            role="combobox"
            aria-expanded={open}
            className={cn(
              'flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-input bg-card px-3.5 text-left text-sm outline-none transition-colors hover:border-foreground/20 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
              selectedIds.length === 0 && 'text-muted-foreground',
            )}
          >
            <span className="truncate">{triggerLabel}</span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[var(--radix-popover-trigger-width)] min-w-[260px] rounded-xl p-0"
        >
          <Command
            filter={(itemValue, search) =>
              itemValue.toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0
            }
          >
            <CommandInput placeholder={placeholder} />
            <CommandList className="max-h-64">
              <CommandEmpty>No course matches that search.</CommandEmpty>
              <CommandGroup>
                {!props.multiple && props.emptyLabel && (
                  <CommandItem
                    value={`__none__ ${props.emptyLabel}`}
                    onSelect={() => {
                      props.onChange('')
                      setOpen(false)
                    }}
                  >
                    <Check className={cn('h-4 w-4', props.value ? 'opacity-0' : 'opacity-100')} />
                    <span className="text-muted-foreground">{props.emptyLabel}</span>
                  </CommandItem>
                )}
                {courses.map((c) => {
                  const on = selectedIds.includes(c.id)
                  return (
                    <CommandItem key={c.id} value={`${c.title} ${c.id}`} onSelect={() => toggle(c.id)}>
                      <Check className={cn('h-4 w-4 text-primary', on ? 'opacity-100' : 'opacity-0')} />
                      <span className="truncate">{c.title}</span>
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {props.multiple && props.value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {props.value.map((cid) => (
            <span
              key={cid}
              className="inline-flex max-w-full items-center gap-1 rounded-full border border-primary/30 bg-primary-tint py-1 pl-3 pr-1.5 text-xs font-medium text-primary"
            >
              <span className="truncate">{titleOf(cid)}</span>
              <button
                type="button"
                onClick={() => toggle(cid)}
                aria-label={`Remove ${titleOf(cid)}`}
                className="grid h-4 w-4 place-items-center rounded-full hover:bg-primary/15"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
