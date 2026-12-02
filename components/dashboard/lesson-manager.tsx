'use client'

import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { BookOpen, Edit, Eye, EyeOff, Trash } from 'lucide-react'
import EmptyState from '@/components/empty-state'
import { createClient } from '@/lib/supabase/client'
import { useState } from 'react'
import { formatISTShortDateTime } from '@/lib/date-utils'

interface Lesson {
  id: string
  title: string
  is_published: boolean
  order_index: number
  scheduled_at?: string | null
}

export default function LessonManager({
  lessons: initialLessons,
}: {
  courseId: string
  lessons: Lesson[]
}) {
  const supabase = createClient()
  const [lessons, setLessons] = useState(initialLessons)
  const [deleting, setDeleting] = useState<string | null>(null)

  const handleTogglePublish = async (lessonId: string, isPublished: boolean) => {
    try {
      await supabase
        .from('lessons')
        .update({ is_published: !isPublished })
        .eq('id', lessonId)

      setLessons(lessons.map(l =>
        l.id === lessonId ? { ...l, is_published: !isPublished } : l
      ))
    } catch (error) {
      console.error('Failed to toggle publish:', error)
    }
  }

  const handleDelete = async (lessonId: string) => {
    if (!confirm('Are you sure you want to delete this lesson?')) return

    setDeleting(lessonId)
    try {
      await supabase.from('lessons').delete().eq('id', lessonId)
      setLessons(lessons.filter(l => l.id !== lessonId))
    } catch (error) {
      console.error('Failed to delete lesson:', error)
    } finally {
      setDeleting(null)
    }
  }

  if (lessons.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title="No lessons yet"
        description="Create your first lesson to get started."
      />
    )
  }

  return (
    <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-premium">
      {lessons.map((lesson, index) => (
        <div
          key={lesson.id}
          className="flex min-h-16 items-center gap-3 px-3 py-3 transition-colors hover:bg-muted/40 sm:gap-4 sm:px-5"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary-tint text-sm font-semibold tabular-nums text-primary">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <Link
              href={`/company/lessons/${lesson.id}`}
              className="block truncate font-medium hover:underline"
              title={lesson.title}
            >
              {lesson.title}
            </Link>
            <p className="truncate text-xs text-muted-foreground">
              {lesson.is_published ? 'Visible to students' : 'Hidden from students'}
              {lesson.scheduled_at ? ` · Class ${formatISTShortDateTime(lesson.scheduled_at)}` : ''}
            </p>
          </div>
          <StatusPill published={lesson.is_published} />
          <div className="flex shrink-0 items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon-sm"
              title={lesson.is_published ? 'Unpublish' : 'Publish'}
              aria-label={lesson.is_published ? 'Unpublish lesson' : 'Publish lesson'}
              onClick={() => handleTogglePublish(lesson.id, lesson.is_published)}
            >
              {lesson.is_published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </Button>
            <Button asChild variant="ghost" size="icon-sm" title="Edit lesson">
              <Link href={`/company/lessons/${lesson.id}`} aria-label="Edit lesson">
                <Edit className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground hover:text-destructive"
              title="Delete"
              aria-label="Delete lesson"
              onClick={() => handleDelete(lesson.id)}
              disabled={deleting === lesson.id}
            >
              <Trash className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}

export function StatusPill({ published }: { published: boolean }) {
  return (
    <span
      className={`hidden shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium sm:inline-flex ${
        published
          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          : 'bg-muted text-muted-foreground'
      }`}
    >
      {published ? 'Published' : 'Draft'}
    </span>
  )
}
