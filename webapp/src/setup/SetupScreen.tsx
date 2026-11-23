import { useState } from 'react'
import type { Currency, Me } from '../api/types'
import { completeOnboarding, updateMe } from '../me/meApi'
import { amountOfExpression } from '../operation/calc'
import { applyLanguage, strings } from '../strings'
import { cn } from '../ui/cn'
import { ChevronLeftIcon } from '../ui/icons'
import { SCREEN } from '../ui/styles'
import { useSubmit } from '../ui/useSubmit'
import { AmountStep } from './AmountStep'
import { CurrencyStep } from './CurrencyStep'
import { LanguageStep } from './LanguageStep'
import { LANGUAGE_ONLY_STEPS, languageOf, SETUP_STEPS, startingCurrency } from './setupChoices'
import { LATER_BUTTON, ROUND_GLASS, TOP_BAR } from './setupStyles'
import { StepDots } from './StepDots'

export function SetupScreen({ me, languageOnly, onDone }: { me: Me; languageOnly: boolean; onDone: (me: Me) => void }) {
  const [stepIndex, setStepIndex] = useState(0)
  const [language, setLanguage] = useState(() => languageOf(me.language))
  const [pickedCurrency, setPickedCurrency] = useState<Currency | null>(null)
  const [amountText, setAmountText] = useState('')
  const submit = useSubmit()
  applyLanguage(language)

  const steps = languageOnly ? LANGUAGE_ONLY_STEPS : SETUP_STEPS
  const step = steps[stepIndex]
  const currency = pickedCurrency ?? startingCurrency(language)
  const lastStep = stepIndex === steps.length - 1

  const finish = async (withAmount: boolean) => {
    const initialBalance = withAmount ? amountOfExpression(amountText) ?? undefined : undefined
    const result = await submit.run(() => (languageOnly ? updateMe({ language }) : completeOnboarding({ language, currency, initialBalance })), strings.saveFailed)
    if (result.ok) onDone(result.value)
  }

  const next = () => (lastStep ? void finish(true) : setStepIndex(stepIndex + 1))

  return (
    <main className={SCREEN} data-screen>
      <div className={TOP_BAR}>
        <button type="button" className={cn(ROUND_GLASS, stepIndex === 0 && 'invisible')} aria-label={strings.setupBack} onClick={() => setStepIndex(stepIndex - 1)}><ChevronLeftIcon /></button>
        <StepDots count={steps.length} current={stepIndex} />
        <button type="button" className={cn(LATER_BUTTON, step !== 'amount' && 'invisible')} onClick={() => void finish(false)}>{strings.setupLater}</button>
      </div>
      {step === 'language' && <LanguageStep language={language} actionLabel={languageOnly ? strings.done : strings.setupNext} pending={submit.pending} error={submit.error?.message ?? null} onPick={setLanguage} onNext={next} />}
      {step === 'currency' && <CurrencyStep currency={currency} onPick={setPickedCurrency} onNext={next} />}
      {step === 'amount' && <AmountStep amountText={amountText} currency={currency} language={language} pending={submit.pending} error={submit.error?.message ?? null} onChange={setAmountText} onFinish={next} />}
    </main>
  )
}
