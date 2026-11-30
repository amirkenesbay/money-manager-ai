import { describe, expect, it } from 'vitest'
import type { Account, Member } from '../api/types'
import { group } from '../test/fixtures'
import { canManageAccount, facesOf, ownerName, ownerOrder, type Owners } from './owners'

const ME = 1
const DANIYAR = 8
const members: Member[] = [
  { userId: ME, name: 'Dev', isOwner: true },
  { userId: DANIYAR, name: 'Данияр', isOwner: false },
]
const owners: Owners = { userId: ME, members }

describe('owners', () => {
  it('puts me first, then others, then shared', () => {
    expect(ownerOrder(owners)).toEqual([ME, DANIYAR, null])
  })

  it('shows two faces for a shared account', () => {
    expect(facesOf(owners, [null]).map((face) => face.initial)).toEqual(['Я', 'Д'])
  })

  it('names owners for headers', () => {
    expect([ME, DANIYAR, null].map((id) => ownerName(owners, id))).toEqual(['Мои', 'Данияр', 'Общие'])
  })

  it('lets me change my own and shared accounts but not another member\'s unless I own the group', () => {
    const accountOf = (ownerId: number | null) => ({ ownerId }) as Account
    const member = group({ isOwner: false })
    expect(canManageAccount(member, owners, accountOf(ME))).toBe(true)
    expect(canManageAccount(member, owners, accountOf(null))).toBe(true)
    expect(canManageAccount(member, owners, accountOf(DANIYAR))).toBe(false)
    expect(canManageAccount(group({ isOwner: true }), owners, accountOf(DANIYAR))).toBe(true)
  })
})
