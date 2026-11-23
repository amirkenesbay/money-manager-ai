import { LANGUAGE_NAMES, LANGUAGES, type Language } from '../i18n/languages'
import { strings } from '../strings'
import { selectionTick } from '../telegram/haptics'
import { Button } from '../ui/Button'
import { cn } from '../ui/cn'
import { SelectionOutline } from '../ui/SelectionOutline'
import { ERROR_TEXT } from '../ui/textStyles'
import { CHOICE, CHOICE_BADGE, STEP } from './setupStyles'
import { LANGUAGE_BADGES } from './setupChoices'

const ORB = 'mx-auto size-26 animate-[levitate_4s_ease-in-out_infinite] rounded-[46%_54%_50%_50%/55%_48%_52%_45%] bg-[radial-gradient(circle_at_34%_28%,#bff3dc,#3fd08c_38%,#0f8a4f_72%,#064d2c)] shadow-[inset_0_2px_1px_rgba(255,255,255,0.7),inset_0_-8px_18px_rgba(0,40,20,0.35),0_22px_44px_var(--glass-accent-glow)]'
const HELLO = 'm-0 animate-[appear_0.4s_var(--liquid-settle)_both] font-num text-[2.5rem] font-hero tracking-[-0.02em]'
const OUTLINE_ID = 'setup-language'

export function LanguageStep({ language, actionLabel, pending, error, onPick, onNext }: {
  language: Language
  actionLabel: string
  pending: boolean
  error: string | null
  onPick: (language: Language) => void
  onNext: () => void
}) {
  return (
    <div className={STEP}>
      <div className="flex flex-col items-center gap-3.5 pt-6 pb-2 text-center">
        <span className={ORB} aria-hidden="true" />
        <h1 key={language} className={HELLO}>{strings.setupHello}</h1>
        <p className="-mt-1.5 text-lg text-muted">{strings.setupLanguageQuestion}</p>
      </div>
      <div className="flex flex-col gap-2.5" role="radiogroup" aria-label={strings.languageLabel}>
        {LANGUAGES.map((code) => (
          <button key={code} type="button" role="radio" className={CHOICE} aria-checked={code === language} onClick={() => { selectionTick(); onPick(code) }}>
            {code === language && <SelectionOutline layoutId={OUTLINE_ID} />}
            <span className={CHOICE_BADGE} aria-hidden="true">{LANGUAGE_BADGES[code]}</span>
            <span className="relative">{LANGUAGE_NAMES[code]}</span>
          </button>
        ))}
      </div>
      {error && <p className={cn(ERROR_TEXT, 'mt-auto')} role="alert">{error}</p>}
      <Button className={error ? undefined : 'mt-auto'} disabled={pending} onClick={onNext}>{actionLabel}</Button>
    </div>
  )
}
