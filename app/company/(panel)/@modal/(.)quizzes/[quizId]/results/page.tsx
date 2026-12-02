import RouteModal from '@/components/route-modal'
import Page from '@/app/company/(panel)/quizzes/[quizId]/results/page'

/** Opened from inside a course → shown as a popup over it. */
export default function Intercepted(props: { params: Promise<{ quizId: string }> }) {
  return (
    <RouteModal title="Quiz results">
      <Page {...(props as any)} />
    </RouteModal>
  )
}
