import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import QuizBuilder from '@/components/admin/quiz-builder'

interface PageProps {
  params: Promise<{ quizId: string }>
}

export default async function EditQuizPage({ params }: PageProps) {
  const { quizId } = await params
  const supabase = await createClient()

  const { data: quiz } = await supabase
    .from('quizzes')
    .select('id, course_id, title, description, xp_reward, is_published, questions, due_date')
    .eq('id', quizId)
    .maybeSingle()

  if (!quiz) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <Button asChild variant="ghost" data-page-back="" className="mb-6">
          <Link data-page-back="" href="/company">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Link>
        </Button>
        <p>Quiz not found.</p>
      </div>
    )
  }

  return (
    <QuizBuilder
      courseId={quiz.course_id}
      quiz={{
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        xp_reward: quiz.xp_reward,
        is_published: quiz.is_published,
        due_date: quiz.due_date,
        questions: Array.isArray(quiz.questions) ? quiz.questions : [],
      }}
    />
  )
}
