import { useEffect } from 'react'
import { motion } from 'motion/react'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { playHaptic } from '../telegram/haptics'
import { Button } from '../ui/Button'
import { CheckIcon } from '../ui/icons'
import { LIQUID_SPRING } from '../ui/liquid'
import { cn } from '../ui/cn'
import { Sheet } from '../ui/Sheet'
import { HINT, SHEET_TITLE } from '../ui/textStyles'

const DEMO_AMOUNT = '-1500'
const RECORD_DELAY_S = 0.75
const RECORD_DELAY_MS = RECORD_DELAY_S * 1000
const TAP_LOOP_S = 2.8
const WAVES = [0, 1, 2]
const WAVE_STAGGER_S = 0.18

const PHONE = 'relative flex h-[170px] w-[96px] flex-col items-center justify-center gap-2.5 rounded-[26px] bg-[#0d0f11] shadow-[0_16px_34px_rgba(0,0,0,0.3),inset_0_0_0_2px_#2a2d31]'
const PAY_PILL = 'whitespace-nowrap rounded-pill bg-white px-2.5 py-1.5 text-[0.8125rem] font-bold text-black'
const CARD = 'h-[42px] w-[66px] rounded-[8px] bg-[linear-gradient(140deg,#3a6fd8,#1f3f8c)]'
const WAVE = 'absolute top-[64px] h-[38px] w-6 rounded-r-full border-2 border-l-0 border-y-transparent border-accent'
const RECORD = 'glass flex w-[128px] flex-col gap-1 rounded-[20px] p-3'
const RECORD_CHECK = 'grid size-7 place-items-center rounded-full bg-glass-accent text-on-glass-accent'

export function ApplePaySoonSheet({ language, onClose }: { language: string; onClose: () => void }) {
  useEffect(() => {
    const recorded = setTimeout(() => playHaptic('coinDrop'), RECORD_DELAY_MS)
    return () => clearTimeout(recorded)
  }, [])

  return (
    <Sheet label={strings.paymentHookTitle} onClose={onClose}>
      <div className="flex h-[220px] items-center justify-center gap-12" aria-hidden="true">
        <motion.div className={PHONE} initial={{ y: 48, opacity: 0, rotate: -10 }} animate={{ y: 0, opacity: 1, rotate: -5 }} transition={LIQUID_SPRING}>
          <motion.div className="flex flex-col items-center gap-2.5" animate={{ x: [0, 8, 0] }} transition={{ duration: TAP_LOOP_S, repeat: Infinity, ease: 'easeInOut' }}>
            <span className={PAY_PILL}>{strings.paymentHookTitle}</span>
            <span className={CARD} />
          </motion.div>
          {WAVES.map((wave) => (
            <motion.span key={wave} className={WAVE} style={{ right: -28 + wave * -7 }} animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: TAP_LOOP_S / 2, repeat: Infinity, delay: wave * WAVE_STAGGER_S }} />
          ))}
        </motion.div>
        <motion.div className={RECORD} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...LIQUID_SPRING, delay: RECORD_DELAY_S }}>
          <span className={RECORD_CHECK}><CheckIcon /></span>
          <b className="font-num text-[1.1875rem] tabular-nums">{formatMoney(DEMO_AMOUNT, 'KZT', language)}</b>
        </motion.div>
      </div>
      <h2 className={cn(SHEET_TITLE, 'text-center')}>{strings.applePaySoonTitle}</h2>
      <p className={cn(HINT, 'm-0 text-center')}>{strings.applePaySoonBody}</p>
      <Button onClick={onClose}>{strings.applePaySoonAction}</Button>
    </Sheet>
  )
}
