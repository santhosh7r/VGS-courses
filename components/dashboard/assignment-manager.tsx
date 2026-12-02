'use client'

import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { Edit, Eye, EyeOff, FileText, Trash } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import EmptyState from '@/components/empty-state'
import { StatusPill } from '@/components/dashboard/lesson-manager'
import { useState } from 'react'
import { formatISTShortDateTime } from '@/lib/date-utils'

interface Assignment {
  id: string
  title: string
  is_published: boolean
  order_index: number
  due_date?: string | null
}

export default function AssignmentManager({
  assignments: initialAssignments,
}: {
  courseId: string
  assignments: Assignment[]
}) {
  const supabase = createClient()
  const [assignments, setAssignments] = useState(initialAssignments)
  const [deleting, setDeleting] = useState<string | null>(null)

  const handleTogglePublish = async (assignmentId: string, isPublished: boolean) => {
    try {
      await supabase
        .from('assignments')
        .update({ is_published: !isPublished })
        .eq('id', assignmentId)

      setAssignments(assignments.map(a =>
        a.id === assignmentId ? { ...a, is_published: !isPublished } : a
      ))
    } catch (error) {
      console.error('Failed to toggle publish:', error)
    }
  }

  const handleDelete = async (assignmentId: string) => {
    if (!confirm('Are you sure you want to delete this assignment?')) return

    setDeleting(assignmentId)
    try {
      await supabase.from('assignments').delete().eq('id', assignmentId)
      setAssignments(assignments.filter(a => a.id !== assignmentId))
    } catch (error) {
      console.error('Failed to delete assignment:', error)
    } finally {
      setDeleting(null)
    }
  }

  if (assignments.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No assignments yet"
        description="Create your first assignment to get started."
      />
    )
  }

  return (
    <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-premium">
      {assignments.map((assignment, index) => (
        <div
          key={assignment.id}
          className="flex min-h-16 items-center gap-3 px-3 py-3 transition-colors hover:bg-muted/40 sm:gap-4 sm:px-5"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary-tint text-sm font-semibold tabular-nums text-primary">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <Link
              href={`/company/assignments/${assignment.id}`}
              className="block truncate font-medium hover:underline"
              title={assignment.title}
            >
              {assignment.title}
            </Link>
            <p className="truncate text-xs text-muted-foreground">
              {assignment.is_published ? 'Visible to students' : 'Hidden from students'}
              {assignment.due_date ? ` · Due ${formatISTShortDateTime(assignment.due_date)}` : ''}
            </p>
          </div>
          <StatusPill published={assignment.is_published} />
          <div className="flex shrink-0 items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon-sm"
              title={assignment.is_published ? 'Unpublish' : 'Publish'}
              aria-label={assignment.is_published ? 'Unpublish assignment' : 'Publish assignment'}
              onClick={() => handleTogglePublish(assignment.id, assignment.is_published)}
            >
              {assignment.is_published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </Button>
            <Button asChild variant="ghost" size="icon-sm" title="Edit assignment">
              <Link href={`/company/assignments/${assignment.id}/edit`} aria-label="Edit assignment">
                <Edit className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="icon-sm" title="View submissions">
              <Link href={`/company/assignments/${assignment.id}`} aria-label="View submissions">
                <FileText className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground hover:text-destructive"
              title="Delete"
              aria-label="Delete assignment"
              onClick={() => handleDelete(assignment.id)}
              disabled={deleting === assignment.id}
            >
              <Trash className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}
