import RouteModal from '@/components/route-modal'
import Page from '@/app/company/(panel)/lessons/[lessonId]/page'

/** Opened from inside a course → shown as a popup over it. */
export default function Intercepted() {
  return (
    <RouteModal title="Lesson">
      <Page />
    </RouteModal>
  )
}
