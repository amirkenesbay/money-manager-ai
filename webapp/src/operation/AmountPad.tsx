import { strings } from '../strings'
import { tapImpact } from '../telegram/haptics'
import { BackspaceIcon } from '../ui/icons'
import { DIVIDE, MINUS, PLUS, TIMES } from './calc'
import { BACKSPACE, CLEAR, type PadKey } from './padKeys'
import { cn } from '../ui/cn'

const PAD_KEY = 'grid h-[clamp(2.375rem,calc((var(--app-height)-var(--inset-top)-var(--inset-bottom)-var(--entry-reserve,26rem))/5),3.5rem)] place-items-center rounded-[1.125rem] border-0 bg-glass font-text text-[1.625rem] text-text tabular-nums shadow-glass-sm backdrop-glass [-webkit-tap-highlight-color:transparent] [transition:transform_var(--press)] active:[transform:scale(0.95)] motion-reduce:transition-none motion-reduce:active:[transform:none]'
const KIND: Record<PadButton['kind'], string> = {
  digit: '',
  operator: 'bg-glass-strong font-action',
  function: 'bg-glass-strong text-[1.25rem] font-action',
}

const DECIMAL = ','
const THOUSANDS = '000'

interface PadButton {
  key: PadKey
  kind: 'digit' | 'operator' | 'function'
  tall?: boolean
}

const digit = (key: string): PadButton => ({ key, kind: 'digit' })
const operator = (key: string, tall = false): PadButton => ({ key, kind: 'operator', tall })

const LAYOUT: PadButton[] = [
  { key: CLEAR, kind: 'function' }, operator(DIVIDE), operator(TIMES), operator(MINUS),
  digit('7'), digit('8'), digit('9'), operator(PLUS, true),
  digit('4'), digit('5'), digit('6'),
  digit('1'), digit('2'), digit('3'),
  digit(THOUSANDS), digit('0'), digit(DECIMAL), { key: BACKSPACE, kind: 'function' },
]

const label = (key: PadKey) => {
  if (key === BACKSPACE) return <BackspaceIcon />
  if (key === CLEAR) return 'С'
  return key
}

const accessibleName = (key: PadKey): string | undefined => {
  if (key === BACKSPACE) return strings.amountErase
  if (key === CLEAR) return strings.amountClear
  return undefined
}

export function AmountPad({ onPress }: { onPress: (key: PadKey) => void }) {
  const press = (key: PadKey) => {
    tapImpact()
    onPress(key)
  }
  return (
    <div className="grid grid-cols-4 gap-2" role="group" aria-label={strings.amountPadLabel}>
      {LAYOUT.map((button) => (
        <button
          key={button.key}
          type="button"
          className={cn(PAD_KEY, KIND[button.kind], button.tall && 'row-span-3 h-auto')}
          aria-label={accessibleName(button.key)}
          onClick={() => press(button.key)}
        >
          {label(button.key)}
        </button>
      ))}
    </div>
  )
}
