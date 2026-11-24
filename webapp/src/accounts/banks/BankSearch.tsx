import { useState } from 'react'
import type { Currency } from '../../currencies'
import { strings } from '../../strings'
import { CHIP } from '../../ui/chipStyles'
import { cn } from '../../ui/cn'
import { TEXT_FIELD } from '../../ui/fieldStyles'
import { ROW_BUTTON, ROW_TITLE, ROWS } from '../../ui/rowStyles'
import { AccountIcon } from '../AccountIcon'
import { tintOf } from '../accountLook'
import type { CatalogBank } from './bankCatalog'
import { logoOf, normalizeBank, searchBanks } from './bankLogos'
import { banksOfRegion, homeRegionOf, regionOrder } from './bankRegions'
import { playHaptic, selectionTick } from '../../telegram/haptics'

const TAB_ON = 'border-transparent bg-glass-accent text-on-glass-accent shadow-glass-accent'
const TILE_LOGO_SHADOW = 'shadow-[0_4px_12px_var(--glass-shade)]'

function BankTile({ bank, onPick }: { bank: CatalogBank; onPick: (bank: CatalogBank) => void }) {
  return (
    <button type="button" className="pressable flex min-w-0 flex-col items-center gap-1.5 border-0 bg-transparent p-0" onClick={() => onPick(bank)}>
      <img src={logoOf(bank)} alt="" className={cn('size-14 rounded-[17px]', TILE_LOGO_SHADOW)} />
      <span className="w-full truncate text-center text-xs">{bank.name}</span>
    </button>
  )
}

export function BankSearch({ query, currency, maxLength, onQuery, onPick }: { query: string; currency: Currency; maxLength: number; onQuery: (query: string) => void; onPick: (bank: CatalogBank) => void }) {
  const [region, setRegion] = useState(() => homeRegionOf(currency))
  const pick = (bank: CatalogBank) => {
    playHaptic('bubblePop')
    onPick(bank)
  }
  const searching = normalizeBank(query) !== ''
  const results = searchBanks(query)
  return (
    <>
      <input className={TEXT_FIELD} enterKeyHint="search" aria-label={strings.accountBankName} placeholder={strings.accountBankExamples} maxLength={maxLength} value={query} onChange={(event) => onQuery(event.target.value)} />
      {!searching && (
        <>
          <div role="tablist" aria-label={strings.accountBankName} className="-mx-gutter flex shrink-0 gap-2 overflow-x-auto px-gutter [scrollbar-width:none]">
            {regionOrder(currency).map((item) => (
              <button key={item} type="button" role="tab" aria-selected={region === item} className={cn(CHIP, 'flex-none whitespace-nowrap', region === item && TAB_ON)} onClick={() => { selectionTick(); setRegion(item) }}>
                {strings.bankRegions[item]}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-x-2 gap-y-3.5" role="tabpanel">
            {banksOfRegion(region).map((bank) => <BankTile key={bank.id} bank={bank} onPick={pick} />)}
          </div>
        </>
      )}
      {results.length > 0 && (
        <ul className={ROWS} aria-label={strings.accountBankName}>
          {results.map((bank) => (
            <li key={bank.id}>
              <button type="button" className={ROW_BUTTON} onClick={() => pick(bank)}>
                <AccountIcon shape="card" tint={tintOf(bank.color)} bank={bank.name} />
                <span className={ROW_TITLE}>{bank.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
