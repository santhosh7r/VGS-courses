import RouteModal from '@/components/route-modal'
import Page from '@/app/company/(panel)/quizzes/[quizId]/page'

/** Opened from inside a course → shown as a popup over it. */
export default function Intercepted(props: { params: Promise<{ quizId: string }> }) {
  return (
    <RouteModal title="Quiz">
      <Page {...(props as any)} />
    </RouteModal>
  )
}
