import { CAPTION } from '../ui/textStyles'
import { AccountIcon } from './AccountIcon'
import type { AccountShape } from './accountLook'

export function AmountSubject({ shape, tint, bank, name, caption }: { shape: AccountShape; tint: string; bank: string; name: string; caption: string }) {
  return (
    <>
      <AccountIcon shape={shape} tint={tint} bank={bank} size="big" />
      <b>{name}</b>
      <span className={CAPTION}>{caption}</span>
    </>
  )
}
