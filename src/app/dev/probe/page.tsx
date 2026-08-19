import { PencilProbe } from '@/components/PencilProbe'

/**
 * Decision 016: the pencil probe stays in the build — it is how we notice an
 * iPadOS update breaking pointer pressure or tilt — but off the child's path.
 * Nothing links here.
 */
export default function ProbePage() {
  return (
    <main
      className="relative z-10 mx-auto flex w-full max-w-2xl flex-col gap-7 px-6 py-10"
      style={{
        paddingTop: 'calc(2.5rem + var(--safe-top))',
        paddingBottom: 'calc(2.5rem + var(--safe-bottom))',
      }}
    >
      <PencilProbe />
    </main>
  )
}
