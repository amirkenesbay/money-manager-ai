const WORD_DELAY_MS = 120
const WORD_SEPARATOR = ' '

export function TypedText({ text, className }: { text: string; className?: string }) {
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      {text.split(WORD_SEPARATOR).map((word, index) => (
        <span key={`${index}-${word}`} className="mr-[0.3em] inline-block animate-[appear_0.25s_ease_both]" style={{ animationDelay: `${index * WORD_DELAY_MS}ms` }} aria-hidden="true">{word}</span>
      ))}
    </span>
  )
}
