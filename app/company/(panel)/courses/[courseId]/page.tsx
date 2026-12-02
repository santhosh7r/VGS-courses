import { redirect } from 'next/navigation'

/** Keep existing course bookmarks and editor return links working. */
export default async function CourseEditorPage({
  params,
}: {
  params: Promise<{ courseId: string }>
}) {
  const { courseId } = await params
  redirect(`/company/course-management/${encodeURIComponent(courseId)}`)
}
