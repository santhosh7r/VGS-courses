import RouteModal from '@/components/route-modal'
import Page from '@/app/company/(panel)/courses/[courseId]/new-quiz/page'

/** Opened from inside a course → shown as a popup over it. */
export default function Intercepted(props: { params: Promise<{ courseId: string }> }) {
  return (
    <RouteModal title="New quiz">
      <Page {...(props as any)} />
    </RouteModal>
  )
}
