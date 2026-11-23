import type { AccountKind } from '../api/types'
import { strings } from '../strings'
import { isCashBank } from './accountLook'

export const MAX_NAME_LENGTH = 30

export const accountCaption = (bank: string, kind: AccountKind): string => `${bank}, ${strings.accountKind(kind).toLowerCase()}`

export const defaultAccountName = (bank: string, kind: AccountKind): string =>
  (isCashBank(bank) ? strings.accountCashNote : `${bank} ${strings.accountKind(kind)}`).slice(0, MAX_NAME_LENGTH)
