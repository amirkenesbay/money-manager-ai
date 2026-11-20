import { strings } from '../../strings'
import { TEXT_FIELD } from '../../ui/fieldStyles'
import { ROW_BUTTON, ROW_TITLE, ROWS } from '../../ui/rowStyles'
import { AccountIcon } from '../AccountIcon'
import { tintOf } from '../accountLook'
import type { CatalogBank } from './bankCatalog'
import { searchBanks } from './bankLogos'

export function BankSearch({ query, maxLength, onQuery, onPick }: { query: string; maxLength: number; onQuery: (query: string) => void; onPick: (bank: CatalogBank) => void }) {
  const results = searchBanks(query)
  return (
    <>
      <input className={TEXT_FIELD} enterKeyHint="search" aria-label={strings.accountBankName} placeholder={strings.accountBankName} maxLength={maxLength} value={query} onChange={(event) => onQuery(event.target.value)} />
      {results.length > 0 && (
        <ul className={ROWS} aria-label={strings.accountBankName}>
          {results.map((bank) => (
            <li key={bank.id}>
              <button type="button" className={ROW_BUTTON} onClick={() => onPick(bank)}>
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
