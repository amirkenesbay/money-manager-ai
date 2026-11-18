import type { Currency } from '../api/types'
import { useMembers } from '../groups/useMembers'
import { strings } from '../strings'
import { memberName, moneyOf, partsOf, type Share } from './share'
import { DEBT_ITEM, DEBT_ITEMS } from './debtStyles'
import { DETAIL_FIELD, DETAIL_FIELDS } from '../operation/operationStyles'
import { CAPTION } from '../ui/textStyles'

export function ShareDetail({ groupId, userId, amount, share, currency, language }: {
  groupId: string
  userId: number
  amount: number
  share: Share
  currency: Currency
  language: string
}) {
  const members = useMembers(groupId)
  if (members.state.status !== 'ready') return null
  const list = members.state.data
  const nameOf = (id: number) => memberName(list, userId, id)
  return (
    <dl className={DETAIL_FIELDS}>
      <div className={DETAIL_FIELD}>
        <dt className={CAPTION}>{strings.paidByLabel}</dt>
        <dd>{nameOf(share.payerId)}</dd>
      </div>
      <div className={DETAIL_FIELD}>
        <dt className={CAPTION}>{strings.paidForLabel}</dt>
        <dd>
          <ul className={DEBT_ITEMS}>
            {[...partsOf(amount, share)].map(([id, part]) => (
              <li key={id} className={DEBT_ITEM}><span>{nameOf(id)}</span><span className="font-num">{moneyOf(part, currency, language)}</span></li>
            ))}
          </ul>
        </dd>
      </div>
    </dl>
  )
}
