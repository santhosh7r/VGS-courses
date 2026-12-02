import Link from 'next/link'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import BrandLogo, { Spark } from '@/components/brand-logo'
import { cn } from '@/lib/utils'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Compass,
  Gauge,
  GraduationCap,
  ListChecks,
  Play,
  MessageSquare,
  Radio,
  Send,
  Trophy,
} from 'lucide-react'

/* ============================================================================
   Rethink Passion — public landing page.
   Minimal, editorial layout: white surfaces, serif display type with italic
   accents, pill controls, soft floating cards and a single red accent.
   Every claim on this page maps to a feature that exists in the platform.
   ========================================================================== */

const CONTAINER = 'mx-auto w-full max-w-6xl px-5 sm:px-8'

const PILL =
  'group inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
const PILL_RED = cn(PILL, 'bg-primary text-primary-foreground shadow-[0_8px_24px_-8px_rgb(237_28_36/0.55)] hover:bg-primary-hover')
const PILL_DARK = cn(PILL, 'bg-foreground text-background hover:bg-foreground/85')
const PILL_LIGHT = cn(PILL, 'border border-border bg-card text-foreground shadow-premium hover:border-foreground/20')

/* ---------- Content ---------- */

const navLinks = [
  { href: '#features', label: 'Features' },
  { href: '#how', label: 'How it works' },
  { href: '#learn', label: "What you'll learn" },
  { href: '#faq', label: 'FAQ' },
]

const steps = [
  { icon: BookOpen, title: 'Learn', text: 'A short, focused lesson introduces one idea each day.' },
  { icon: Radio, title: 'Practise', text: 'Mentors push live tasks during class. You try it right away.' },
  { icon: Send, title: 'Submit', text: 'Hand in a real assignment that puts the idea to work.' },
  { icon: Trophy, title: 'Level up', text: 'Get feedback, earn XP and watch your score climb.' },
]

/* Skills for the "What you'll learn" section */
const skills: { title: string; text: string; tags: string[]; flow?: boolean }[] = [
  {
    title: 'Prompt engineering',
    text: 'Write prompts that get reliable, high-quality answers the first time, using roles, context, examples and clear output formats.',
    tags: ['Role', 'Context', 'Task', 'Examples', 'Format'],
  },
  {
    title: 'Agentic AI',
    text: 'Understand how AI agents break a goal into steps, use tools and check their own work, then design simple agent workflows of your own.',
    tags: ['Goal', 'Plan', 'Use tools', 'Act', 'Check'],
    flow: true,
  },
  {
    title: 'Automate boring work',
    text: 'Turn repetitive tasks into repeatable AI workflows and get hours back every week.',
    tags: ['Status reports', 'Inbox triage', 'Meeting notes', 'Spreadsheets'],
  },
  {
    title: 'AI for research & writing',
    text: 'Use AI as a research partner and editor to summarise, analyse, draft and refine with confidence.',
    tags: ['Summarise', 'Analyse', 'Draft', 'Refine'],
  },
  {
    title: 'AI in your day-to-day',
    text: 'Build simple habits that bring AI into planning, learning and everyday decisions.',
    tags: ['Plan your week', 'Learn any topic', 'Better emails', 'Decisions'],
  },
]

const audiences = [
  {
    icon: GraduationCap,
    title: 'Students',
    text: 'Graduate with the practical AI skills employers now expect, backed by graded work.',
  },
  {
    icon: Briefcase,
    title: 'Working professionals',
    text: 'Hand the repetitive, boring parts of your job to AI and spend your time on work that matters.',
  },
  {
    icon: Compass,
    title: 'Beginners',
    text: 'No background needed. The programme starts with the foundations and builds daily.',
  },
]

const faqs = [
  {
    q: 'What exactly will I learn?',
    a: 'Prompt engineering from first principles, how to use AI for research, writing and analysis, how agentic AI systems plan and use tools, and how to automate the repetitive parts of your day-to-day work.',
  },
  {
    q: 'What is agentic AI, and will I work with it?',
    a: 'Agentic AI goes beyond answering a single prompt: an agent breaks a goal into steps, uses tools and checks its own work. You learn how agents work and how to design simple agent workflows for real tasks.',
  },
  {
    q: 'Do I need a technical background?',
    a: 'No. The programme starts with the foundations of AI and prompting, and every day builds on the last. If you can write an email, you can start here.',
  },
  {
    q: 'How is the programme structured?',
    a: 'It is organised into day-by-day modules. Each day has a short lesson with resources, and most include a quiz or a hands-on assignment so you practise immediately.',
  },
  {
    q: 'What happens during live sessions?',
    a: 'Each course has a live playground. During class, mentors post tasks and announcements in real time and you respond right inside the platform.',
  },
  {
    q: 'How does mentor feedback work?',
    a: 'You submit assignments on the platform. A mentor reviews each submission, approves it or asks for changes, and leaves written feedback.',
  },
  {
    q: 'What is the Execution Score?',
    a: 'A 0–100 measure of how consistently you execute. It combines lessons completed, assignments approved and your learning streak.',
  },
  {
    q: 'How do I get access?',
    a: 'Access is invite-only. Once your admin approves your email address, sign in with your email and password.',
  },
]

/* ============================================================================ */

export default function Home() {
  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      {/* ===================== Header ===================== */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-lg">
        <nav className={cn(CONTAINER, 'grid h-[72px] grid-cols-[1fr_auto] items-center md:grid-cols-[1fr_auto_1fr]')}>
          <Link href="/" aria-label="Rethink Passion home" className="justify-self-start">
            <BrandLogo variant="wordmark" className="h-6 sm:h-7" />
          </Link>

          <div className="hidden items-center rounded-full border border-border bg-card/80 p-1 shadow-premium md:flex">
            {navLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="rounded-full px-4 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {l.label}
              </a>
            ))}
          </div>

          <div className="justify-self-end">
            <a href="/auth/login" className={cn(PILL_DARK, 'h-9 px-4 sm:h-10')}>
              Sign in
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </div>
        </nav>
      </header>

      {/* ===================== Hero (Mindly-style, fits one screen) ===================== */}
      <section className="relative overflow-hidden lg:h-[calc(100svh-72px)] lg:max-h-[880px] lg:min-h-[660px]">
        <div className={cn(CONTAINER, 'relative h-full pt-10 sm:pt-14 lg:pt-[clamp(2rem,6vh,4.5rem)]')}>
          {/* Connector curves: side cards → orbit cards. Bottom-anchored fixed geometry (xl only). */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1088 320"
            className="pointer-events-none absolute bottom-0 left-1/2 hidden h-[320px] w-[1088px] -translate-x-1/2 text-border xl:block"
            fill="none"
          >
            <path d="M140 22 C 140 160, 230 222, 330 222" stroke="currentColor" strokeWidth="1.25" />
            <circle cx="330" cy="222" r="3.5" fill="currentColor" />
            <path d="M948 152 C 948 212, 880 234, 768 234" stroke="currentColor" strokeWidth="1.25" />
            <circle cx="768" cy="234" r="3.5" fill="currentColor" />
          </svg>

          {/* Rotating badge */}
          <div className="absolute right-12 top-10 hidden xl:block" aria-hidden="true">
            <RotatingBadge />
          </div>

          {/* Left floating card */}
          <div
            aria-hidden="true"
            className="animate-float absolute bottom-[300px] left-8 hidden w-[13.5rem] -rotate-[4deg] rounded-[28px] border border-border bg-card p-6 shadow-float xl:block"
          >
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary-tint text-primary">
              <Spark className="h-4 w-4" />
            </span>
            <p className="mt-5 text-[17px] font-medium leading-snug tracking-[-0.01em]">
              Turn lessons
              <br />
              into progress.
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">Learn, practise, submit.</p>
          </div>

          {/* Right floating card */}
          <div
            aria-hidden="true"
            className="animate-float-delayed absolute bottom-[170px] right-8 hidden w-[13.5rem] rotate-[4deg] rounded-[28px] border border-border bg-card p-6 shadow-float xl:block"
          >
            <div className="flex -space-x-2">
              {['MR', 'AK', 'SP'].map((i, n) => (
                <span
                  key={i}
                  className={cn(
                    'grid h-9 w-9 place-items-center rounded-full border-2 border-card text-[10px] font-semibold',
                    n === 0 ? 'bg-foreground text-background' : n === 1 ? 'bg-primary text-white' : 'bg-muted text-foreground',
                  )}
                >
                  {i}
                </span>
              ))}
              <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-card bg-card text-sm text-muted-foreground shadow-premium">
                +
              </span>
            </div>
            <p className="mt-5 text-[17px] font-medium leading-snug tracking-[-0.01em]">
              Feedback,
              <br />
              every time.
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">Mentors review each submission.</p>
          </div>

          {/* Copy */}
          <div className="relative z-10 mx-auto max-w-[860px] text-center animate-fade-rise">
            <h1 className="font-display text-[46px] leading-[0.95] tracking-[-0.025em] min-[400px]:text-[52px] sm:text-[72px] lg:text-[clamp(64px,10.5vh,92px)]">
              Learn AI by doing,
              <span className="block italic">one day at a time.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-[22rem] text-[15px] leading-relaxed text-muted-foreground sm:mt-6 sm:max-w-md sm:text-[17px]">
              Master prompt engineering, agentic AI and everyday automation through short daily
              lessons, live practice and mentor feedback.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              <a href="/auth/login" className={cn(PILL_DARK, 'px-4 sm:px-5')}>
                <span className="sm:hidden">Start learning</span>
                <span className="hidden sm:inline">Sign in to start</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </a>
              <a href="#how" className={cn(PILL_LIGHT, 'pl-2 pr-4 sm:pr-5')}>
                <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-white">
                  <Play className="ml-0.5 h-3 w-3 fill-current" />
                </span>
                <span className="sm:hidden">How it works</span>
                <span className="hidden sm:inline">See how it works</span>
              </a>
            </div>
          </div>

          {/* Centre visual — in flow on small screens, pinned to the bottom edge on desktop */}
          <HeroOrbit />

          {/* Bottom-left note */}
          <div className="absolute bottom-10 left-8 hidden w-44 xl:block">
            <div className="h-px w-10 bg-foreground/25" />
            <p className="mt-4 text-[15px] leading-snug text-muted-foreground">
              Built for learners
              <br />
              who finish.
            </p>
            <div className="mt-4 flex -space-x-2">
              {[
                ['AR', 'bg-foreground text-background'],
                ['PN', 'bg-primary text-white'],
                ['RV', 'bg-muted text-foreground'],
                ['KS', 'bg-foreground/80 text-background'],
              ].map(([t, c]) => (
                <span
                  key={t}
                  className={cn('grid h-9 w-9 place-items-center rounded-full border-2 border-background text-[10px] font-semibold', c)}
                >
                  {t}
                </span>
              ))}
              <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-background bg-card text-sm text-muted-foreground shadow-premium">
                +
              </span>
            </div>
          </div>

          {/* Bottom-right note */}
          <div className="absolute bottom-10 right-8 hidden w-44 xl:block">
            <Spark className="ml-14 h-5 w-5 text-foreground" />
            <div className="mt-6 flex items-start gap-4">
              <div className="mt-2.5 h-px w-10 shrink-0 bg-foreground/25" />
              <p className="text-[15px] leading-snug text-muted-foreground">
                Less theory.
                <br />
                More doing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== Features ===================== */}
      <section id="features" className="scroll-mt-24 border-t border-border bg-surface py-16 sm:py-24 lg:py-32">
        <div className={CONTAINER}>
          <SectionHeading
            eyebrow="Inside the platform"
            title="A dedicated space"
            italic="for learning that sticks."
            text="Lessons, live practice, grading and progress live together, so you spend your time learning instead of hunting for links."
          />

          <div className="mt-12 grid gap-4 sm:mt-16 md:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              className="lg:col-span-2"
              icon={MessageSquare}
              title="Live class playground"
              text="During class, mentors broadcast tasks and announcements in real time. Respond in-app and see who's done."
            >
              <div className="space-y-2">
                <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-3">
                  <span className="mt-0.5 rounded-full bg-primary-tint px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                    Task
                  </span>
                  <p className="text-sm">Rewrite this prompt so the model takes on a clear role.</p>
                </div>
                <div className="flex items-center justify-between rounded-2xl border border-border bg-card p-3 text-sm">
                  <span className="text-muted-foreground">12 of 18 learners completed</span>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-foreground px-3 py-1 text-xs font-medium text-background">Mark done</span>
                </div>
              </div>
            </FeatureCard>

            <FeatureCard icon={BookOpen} title="Day-by-day lessons" text="Short, sequenced lessons with resources you can come back to.">
              <ul className="space-y-1.5 text-sm">
                {[
                  ['Anatomy of great prompts', true],
                  ['Core prompting techniques', true],
                  ['Advanced structuring', false],
                ].map(([t, done]) => (
                  <li key={t as string} className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2">
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                    ) : (
                      <span className="h-4 w-4 shrink-0 rounded-full border border-input" />
                    )}
                    <span className={done ? '' : 'text-muted-foreground'}>{t}</span>
                  </li>
                ))}
              </ul>
            </FeatureCard>

            <FeatureCard icon={Send} title="Mentor-graded assignments" text="Every submission is reviewed, with written feedback.">
              <div className="rounded-2xl border border-border bg-card p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">Learning assistant</span>
                  <span className="shrink-0 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600">
                    Approved
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  “Great constraints. Add an example output next time.”
                </p>
              </div>
            </FeatureCard>

            <FeatureCard icon={ListChecks} title="Quizzes that stick" text="Quick checks after lessons, with a full review of your answers.">
              <div className="space-y-1.5 text-sm">
                {['The role', 'The output format', 'The greeting'].map((o, i) => (
                  <div
                    key={o}
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl border px-3 py-2',
                      i === 1 ? 'border-primary/40 bg-primary-tint' : 'border-border bg-card text-muted-foreground',
                    )}
                  >
                    <span className={cn('h-3.5 w-3.5 rounded-full border', i === 1 ? 'border-primary bg-primary' : 'border-input')} />
                    {o}
                  </div>
                ))}
              </div>
            </FeatureCard>

            <FeatureCard icon={Trophy} title="XP, streaks & leaderboard" text="Points, daily streaks and badges keep momentum visible.">
              <ul className="space-y-1.5 text-sm">
                {[
                  { n: 1, name: 'Learner A', xp: '1,420' },
                  { n: 2, name: 'Learner B', xp: '1,310' },
                  { n: 3, name: 'You', xp: '1,240', me: true },
                ].map((r) => (
                  <li
                    key={r.n}
                    className={cn(
                      'flex items-center gap-3 rounded-xl border px-3 py-2',
                      r.me ? 'border-primary/40 bg-primary-tint font-medium' : 'border-border bg-card',
                    )}
                  >
                    <span className="w-3 text-xs text-muted-foreground">{r.n}</span>
                    <span className="flex-1">{r.name}</span>
                    <span className="text-xs text-muted-foreground">{r.xp} XP</span>
                  </li>
                ))}
              </ul>
            </FeatureCard>

            <FeatureCard icon={CalendarDays} title="Your calendar" text="Live sessions and deadlines in a single weekly view.">
              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px]">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                  <div key={i} className="space-y-1.5">
                    <span className="block text-muted-foreground">{d}</span>
                    <span
                      className={cn(
                        'grid aspect-square place-items-center rounded-lg border',
                        i === 2
                          ? 'border-primary bg-primary text-white'
                          : i === 0 || i === 4
                            ? 'border-border bg-card font-medium'
                            : 'border-transparent text-muted-foreground',
                      )}
                    >
                      {i + 10}
                    </span>
                  </div>
                ))}
              </div>
            </FeatureCard>

            <FeatureCard
              className="lg:col-span-2"
              icon={Gauge}
              title="Execution Score"
              text="One 0–100 number that shows how consistently you execute, and where to focus next."
            >
              <div className="grid items-center gap-5 rounded-2xl border border-border bg-card p-4 sm:grid-cols-[auto_1fr]">
                <div className="flex items-baseline gap-1.5 sm:pr-5 sm:border-r sm:border-border">
                  <span className="font-display text-5xl leading-none">82</span>
                  <span className="text-xs text-muted-foreground">/ 100</span>
                </div>
                <div className="space-y-3">
                  {[
                    { l: 'Lessons completed', w: 45, v: 86 },
                    { l: 'Assignments approved', w: 35, v: 78 },
                    { l: 'Streak momentum', w: 20, v: 71 },
                  ].map((p) => (
                    <div key={p.l}>
                      <div className="flex justify-between text-xs">
                        <span>{p.l}</span>
                        <span className="text-muted-foreground">{p.w}% weight</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${p.v}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </FeatureCard>
          </div>
        </div>
      </section>

      {/* ===================== How it works ===================== */}
      <section id="how" className="scroll-mt-24 py-16 sm:py-24 lg:py-32">
        <div className={CONTAINER}>
          <SectionHeading
            eyebrow="How it works"
            title="Four simple steps,"
            italic="every single day."
            text="Every day follows the same loop, so you always know what to do next."
          />

          <ol className="relative mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:mt-16 lg:grid-cols-4 lg:gap-6">
            <div aria-hidden="true" className="absolute left-[12.5%] right-[12.5%] top-7 hidden h-px bg-border lg:block" />
            {steps.map((s, i) => {
              const Icon = s.icon
              return (
                <li key={s.title} className="relative flex flex-col items-center text-center">
                  <span
                    className={cn(
                      'relative grid h-14 w-14 place-items-center rounded-full border bg-card shadow-premium',
                      i === 0 ? 'border-primary text-primary' : 'border-border text-foreground',
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="mt-5 text-xs font-medium text-muted-foreground">Step {i + 1}</span>
                  <h3 className="mt-1 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 max-w-[15rem] text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      {/* ===================== What you'll learn (editorial index) ===================== */}
      <section id="learn" className="scroll-mt-24 border-t border-border py-16 sm:py-24 lg:py-32">
        <div className={CONTAINER}>
          <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
            <div>
              <Eyebrow>What you&apos;ll learn</Eyebrow>
              <h2 className="mt-4 font-display text-[44px] leading-[1] sm:text-6xl">
                Practical AI skills
                <span className="block italic">you&apos;ll use every day.</span>
              </h2>
            </div>
            <p className="max-w-md text-base leading-relaxed text-muted-foreground lg:justify-self-end">
              From writing your first great prompt to handing whole workflows to AI agents, every
              skill is aimed at the work you actually do.
            </p>
          </div>

          <ol className="mt-14 border-t border-foreground/15 sm:mt-16">
            {skills.map((skill, i) => (
              <li
                key={skill.title}
                className="group grid gap-3 border-b border-border py-8 sm:py-9 md:grid-cols-[64px_minmax(0,1fr)_minmax(0,1.15fr)] md:items-start md:gap-10"
              >
                <span className="font-display text-xl italic leading-none text-primary md:pt-3">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="font-display text-[34px] leading-[1.02] transition-transform duration-300 group-hover:translate-x-1 sm:text-[44px]">
                  {skill.title}
                </h3>
                <div className="md:pt-1.5">
                  <p className="text-[15px] leading-relaxed text-muted-foreground">{skill.text}</p>
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    {skill.tags.map((tag, t) => (
                      <span key={tag} className="inline-flex items-center gap-2">
                        <span className="rounded-full border border-border bg-card px-3 py-1 text-xs text-foreground/80 transition-colors group-hover:border-foreground/20">
                          {tag}
                        </span>
                        {skill.flow && t < skill.tags.length - 1 && (
                          <ArrowRight className="h-3 w-3 text-subtle-foreground" />
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ===================== Who it's for ===================== */}
      <section className="border-t border-border bg-surface py-16 sm:py-24 lg:py-32">
        <div className={CONTAINER}>
          <SectionHeading eyebrow="Who it's for" title="Made for anyone" italic="ready to use AI well." />
          <div className="mt-16 grid gap-4 md:grid-cols-3">
            {audiences.map((a) => {
              const Icon = a.icon
              return (
                <div key={a.title} className="rounded-3xl border border-border bg-card p-7 shadow-premium shadow-premium-hover">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary-tint text-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-6 text-lg font-semibold">{a.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a.text}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ===================== FAQ ===================== */}
      <section id="faq" className="scroll-mt-24 py-16 sm:py-24 lg:py-32">
        <div className={cn(CONTAINER, 'grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20')}>
          <div>
            <Eyebrow>FAQ</Eyebrow>
            <h2 className="mt-4 font-display text-[44px] leading-[1] sm:text-6xl">
              Questions,
              <span className="block italic">answered.</span>
            </h2>
            <p className="mt-6 max-w-sm text-base leading-relaxed text-muted-foreground">
              Anything else? Your programme admin can help with access and scheduling.
            </p>
          </div>

          <Accordion type="single" collapsible className="space-y-3">
            {faqs.map((f) => (
              <AccordionItem
                key={f.q}
                value={f.q}
                className="rounded-2xl border border-border bg-card px-5 shadow-premium last:border-b data-[state=open]:border-foreground/15"
              >
                <AccordionTrigger className="py-5 text-left text-[15px] font-medium hover:no-underline">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="pb-5 pr-6 text-sm leading-relaxed text-muted-foreground">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* ===================== CTA + Footer (Graphy-style) ===================== */}
      <footer className="relative overflow-hidden bg-surface pt-6">
        <div className={CONTAINER}>
          <div className="relative -mt-0 overflow-hidden rounded-[32px] bg-[#0a0a0a] px-6 pb-20 pt-24 text-center sm:px-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-full bg-[radial-gradient(75%_65%_at_50%_-8%,rgb(255_255_255/0.75)_0%,rgb(255_255_255/0.22)_38%,transparent_72%)]"
            />
            <div className="relative">
              <h2 className="mx-auto max-w-2xl font-display text-5xl leading-[1] text-white sm:text-6xl">
                Ready to put <span className="italic">AI to work?</span>
              </h2>
              <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-white/60">
                Sign in and pick up exactly where your programme left off.
              </p>
              <a href="/auth/login" className={cn(PILL, 'mt-9 bg-white text-[#0a0a0a] hover:bg-white/90')}>
                Sign in
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </a>
            </div>
          </div>

          <div className="relative z-10 mt-6 rounded-[28px] border border-border bg-card p-8 shadow-float sm:p-10">
            <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
              <div className="col-span-2 md:col-span-1">
                <BrandLogo variant="wordmark" className="h-7" />
                <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted-foreground">
                  A day-by-day programme that turns AI know-how into everyday skill.
                </p>
              </div>
              <FooterColumn
                title="Programme"
                links={[
                  { label: 'Features', href: '#features' },
                  { label: 'How it works', href: '#how' },
                  { label: "What you'll learn", href: '#learn' },
                  { label: 'FAQ', href: '#faq' },
                ]}
              />
              <FooterColumn
                title="Platform"
                links={[
                  { label: 'Sign in', href: '/auth/login' },
                  { label: 'Dashboard', href: '/dashboard' },
                  { label: 'Leaderboard', href: '/dashboard/leaderboard' },
                ]}
              />
              <FooterColumn
                title="Company"
                links={[{ label: 'Velozity Global Solutions', href: 'https://www.velozityglobal.com/', external: true }]}
              />
            </div>
            <div className="mt-10 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <p>
                &copy; {new Date().getFullYear()}{' '}
                <a
                  href="https://www.velozityglobal.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
                >
                  Velozity Global Solutions
                </a>. All rights reserved.
              </p>
              <p>Built for learners who finish what they start.</p>
            </div>
          </div>
        </div>

        {/* Oversized watermark, cropped by the page edge */}
        <div aria-hidden="true" className="pointer-events-none mt-4 h-[11vw] select-none overflow-hidden">
          <p className="whitespace-nowrap text-center font-display text-[13.5vw] leading-[0.85] text-foreground/[0.06]">
            Rethink Passion
          </p>
        </div>
      </footer>
    </div>
  )
}

/* ============================================================================
   Building blocks
   ========================================================================== */

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium text-primary">
      <Spark className="h-3.5 w-3.5" />
      {children}
    </span>
  )
}

function SectionHeading({
  eyebrow,
  title,
  italic,
  text,
}: {
  eyebrow: string
  title: string
  italic: string
  text?: string
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-4 font-display text-[44px] leading-[1] sm:text-6xl">
        {title}
        <span className="block italic">{italic}</span>
      </h2>
      {text && <p className="mx-auto mt-6 max-w-lg text-base leading-relaxed text-muted-foreground">{text}</p>}
    </div>
  )
}

function FeatureCard({
  icon: Icon,
  title,
  text,
  children,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  text: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col rounded-3xl border border-border bg-card p-6 shadow-premium sm:p-7', className)}>
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-tint text-primary">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <h3 className="mt-5 text-lg font-semibold">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
      <div className="mt-6 flex-1 rounded-2xl bg-surface p-3">{children}</div>
    </div>
  )
}

function FooterColumn({
  title,
  links,
}: {
  title: string
  links: { label: string; href: string; external?: boolean }[]
}) {
  return (
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
        {links.map((l) => (
          <li key={l.label}>
            {l.external ? (
              <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-foreground">
                {l.label}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : l.href.startsWith('#') ? (
              <a href={l.href} className="hover:text-foreground">
                {l.label}
              </a>
            ) : (
              <a href={l.href} className="hover:text-foreground">
                {l.label}
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Circular rotating text badge. */
function RotatingBadge() {
  return (
    <div className="relative h-28 w-28">
      <svg viewBox="0 0 100 100" className="animate-spin-slow h-full w-full text-foreground">
        <defs>
          <path id="badge-circle" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
        </defs>
        <text className="fill-current text-[9.5px] uppercase tracking-[0.2em]">
          <textPath href="#badge-circle">Learn by doing · Every single day ·</textPath>
        </text>
      </svg>
      <Spark className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 text-primary" />
    </div>
  )
}

/**
 * Centre visual: the AI emblem with the programme's daily loop orbiting it as
 * tilted glass cards (a nod to the Mindly reference). Fixed 720×440 stage,
 * scaled down on smaller screens so the composition never breaks.
 */
function HeroOrbit() {
  const cards = [
    { icon: BookOpen, title: 'Learn', text: 'Short daily lessons.', tint: 'bg-primary-tint text-primary', pos: 'left-[70px] top-[70px]', tilt: '[transform:perspective(900px)_rotateY(24deg)_rotate(-6deg)]' },
    { icon: Radio, title: 'Practise', text: 'Live tasks in class.', tint: 'bg-foreground text-background', pos: 'left-[120px] top-[250px]', tilt: '[transform:perspective(900px)_rotateY(18deg)_rotate(4deg)]' },
    { icon: Send, title: 'Submit', text: 'Mentor feedback.', tint: 'bg-primary text-white', pos: 'right-[70px] top-[90px]', tilt: '[transform:perspective(900px)_rotateY(-24deg)_rotate(6deg)]' },
    { icon: Trophy, title: 'Level up', text: 'XP, streaks & score.', tint: 'bg-muted text-foreground', pos: 'right-[110px] top-[265px]', tilt: '[transform:perspective(900px)_rotateY(-18deg)_rotate(-4deg)]' },
  ]

  return (
    <div
      aria-hidden="true"
      className="relative mx-auto mt-8 h-[215px] w-full max-w-[720px] sm:mt-12 sm:h-[340px] lg:absolute lg:bottom-0 lg:left-1/2 lg:mt-0 lg:h-[340px] lg:w-[720px] lg:-translate-x-1/2"
    >
      <div className="absolute left-1/2 top-0 h-[440px] w-[720px] origin-top -translate-x-1/2 scale-[0.5] min-[400px]:scale-[0.54] sm:scale-[0.85]">
        {/* soft glow + orbit ellipse */}
        <div className="absolute left-1/2 top-[150px] h-[300px] w-[420px] -translate-x-1/2 rounded-full bg-primary/15 blur-[80px]" />
        <div className="absolute left-1/2 top-[110px] h-[300px] w-[680px] -translate-x-1/2 rounded-[100%] border border-border" />

        {/* decorative glass tiles for depth */}
        <div className="absolute left-[18px] top-[150px] h-[150px] w-[70px] rounded-2xl border border-border/70 bg-gradient-to-b from-card to-transparent [transform:perspective(900px)_rotateY(40deg)]" />
        <div className="absolute right-[18px] top-[160px] h-[150px] w-[70px] rounded-2xl border border-border/70 bg-gradient-to-b from-card to-transparent [transform:perspective(900px)_rotateY(-40deg)]" />

        {/* emblem */}
        <div className="absolute left-1/2 top-[70px] -translate-x-1/2">
          <div className="relative grid h-[300px] w-[300px] place-items-center rounded-full bg-gradient-to-b from-card to-muted shadow-float">
            <div className="absolute inset-3 rounded-full border border-border" />
            <img src="/brand/velozity-mark.svg" alt="" className="relative h-[200px] w-[200px] select-none drop-shadow-[0_18px_30px_rgb(237_28_36/0.25)]" draggable={false} />
          </div>
        </div>

        {/* orbiting step cards */}
        {cards.map((c) => {
          const Icon = c.icon
          return (
            <div
              key={c.title}
              className={cn(
                'absolute flex w-[190px] items-center gap-3 rounded-2xl border border-white/70 bg-card/80 p-3.5 shadow-float backdrop-blur-md',
                c.pos,
                c.tilt,
              )}
            >
              <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', c.tint)}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold leading-tight">{c.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{c.text}</span>
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
