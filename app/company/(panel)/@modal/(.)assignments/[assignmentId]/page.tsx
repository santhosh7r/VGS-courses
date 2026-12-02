import RouteModal from '@/components/route-modal'
import Page from '@/app/company/(panel)/assignments/[assignmentId]/page'

/** Opened from inside a course → shown as a popup over it. */
export default function Intercepted(props: { params: Promise<{ assignmentId: string }> }) {
  return (
    <RouteModal title="Assignment">
      <Page {...(props as any)} />
    </RouteModal>
  )
}
