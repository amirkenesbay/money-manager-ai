import { describe, expect, it } from 'vitest'
import type { Member } from '../api/types'
import { facesOf, ownerName, ownerOrder, type Owners } from './owners'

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
})
