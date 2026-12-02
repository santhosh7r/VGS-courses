import RouteModal from '@/components/route-modal'
import Page from '@/app/company/(panel)/submissions/[submissionId]/page'

/** Opened from inside a course → shown as a popup over it. */
export default function Intercepted(props: { params: Promise<{ submissionId: string }> }) {
  return (
    <RouteModal title="Submission">
      <Page {...(props as any)} />
    </RouteModal>
  )
}
