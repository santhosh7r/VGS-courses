'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

const EMPTY_FORM = { title: '', description: '', durationWeeks: '8' }

/** "New Course" button that opens a dialog to create a course in place. */
export default function NewCourseDialog({
  label = 'New Course',
  className,
}: {
  label?: string
  className?: string
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState(EMPTY_FORM)

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleOpenChange = (next: boolean) => {
    if (loading) return
    setOpen(next)
    if (!next) {
      setFormData(EMPTY_FORM)
      setError(null)
    }
  }

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      // Server route: creates the course and, for staff, assigns it to them.
      const res = await fetch('/api/company/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          duration_weeks: formData.durationWeeks,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data?.error ?? 'Could not create the course.')
        return
      }

      router.push(`/company/course-management/${data.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className={className}>
          <Plus className="w-4 h-4 mr-2" />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-h-[88vh] sm:max-w-lg">
        <DialogHeader className="shrink-0 px-6 pb-4 pr-12 pt-6 sm:px-7 sm:pt-7">
          <DialogTitle>Create New Course</DialogTitle>
          <DialogDescription>
            Add a new course to the platform. You can assign students to it afterwards.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreateCourse} className="flex min-h-0 flex-1 flex-col">

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-6 pt-1 sm:px-7">
          <div>
            <label htmlFor="title" className="text-sm font-medium mb-2 block">
              Course Title
            </label>
            <Input
              id="title"
              name="title"
              placeholder="e.g., React Fundamentals"
              value={formData.title}
              onChange={handleChange}
              required
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="description" className="text-sm font-medium mb-2 block">
              Course Description
            </label>
            <Textarea
              id="description"
              name="description"
              placeholder="Describe what students will learn in this course..."
              value={formData.description}
              onChange={handleChange}
              className="min-h-28"
            />
          </div>

          <div className="max-w-xs">
            <label htmlFor="durationWeeks" className="text-sm font-medium mb-2 block">
              Duration (weeks)
            </label>
            <Input
              id="durationWeeks"
              name="durationWeeks"
              type="number"
              min="1"
              max="52"
              value={formData.durationWeeks}
              onChange={handleChange}
            />
          </div>

          {error && <div className="text-sm text-destructive">{error}</div>}


          </div>
          <DialogFooter className="shrink-0 gap-2 border-t border-border bg-card px-6 py-4 sm:px-7">
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create Course'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
