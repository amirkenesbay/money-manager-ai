import { useCallback } from 'react'
import type { Account, Group, Member } from '../api/types'
import { useAsync } from '../api/useAsync'
import { fetchMembers } from '../groups/groupsApi'
import { strings } from '../strings'
import { tintOf } from './accountLook'

const ME_TINT = tintOf('BLUE')
const MEMBER_TINTS = [tintOf('VIOLET'), tintOf('PINK'), tintOf('TEAL'), tintOf('ORANGE'), tintOf('GREEN')]
const SHARED_FACES = 2

export type OwnerId = number | null

export interface Owners {
  userId: number
  members: Member[]
}

export interface OwnerFace {
  key: string
  initial: string
  tint: string
}

const NO_MEMBERS: Member[] = []

export function useOwners(group: Group, userId: number): Owners | null {
  const shared = group.type === 'SHARED'
  const load = useCallback((signal: AbortSignal) => (shared ? fetchMembers(group.id, signal) : Promise.resolve(NO_MEMBERS)), [group.id, shared])
  const members = useAsync(load, `members:${group.id}`)
  if (!shared || members.state.status !== 'ready') return null
  return { userId, members: members.state.data }
}

const others = (owners: Owners): Member[] => owners.members.filter((member) => member.userId !== owners.userId)

function faceOf(owners: Owners, userId: number): OwnerFace {
  if (userId === owners.userId) return { key: String(userId), initial: strings.accountMeInitial, tint: ME_TINT }
  const index = others(owners).findIndex((member) => member.userId === userId)
  const name = owners.members.find((member) => member.userId === userId)?.name ?? ''
  return { key: String(userId), initial: name.charAt(0).toUpperCase(), tint: MEMBER_TINTS[Math.max(0, index) % MEMBER_TINTS.length] }
}

export function facesOf(owners: Owners, ownerIds: OwnerId[]): OwnerFace[] {
  const shared = ownerIds.includes(null)
  const ids = shared ? [owners.userId, ...others(owners).map((member) => member.userId)].slice(0, SHARED_FACES) : [...new Set(ownerIds)]
  return ids.filter((id): id is number => id !== null).map((id) => faceOf(owners, id))
}

export const canManageAccount = (group: Group, owners: Owners | null, account: Account): boolean =>
  account.ownerId === null || group.isOwner || account.ownerId === owners?.userId

export const ownerIdsOf = (accounts: Account[]): OwnerId[] => [...new Set(accounts.map((account) => account.ownerId))]

export function ownerName(owners: Owners, ownerId: OwnerId): string {
  if (ownerId === null) return strings.accountsShared
  if (ownerId === owners.userId) return strings.accountsMine
  return owners.members.find((member) => member.userId === ownerId)?.name ?? ''
}

export function ownerOrder(owners: Owners): OwnerId[] {
  return [owners.userId, ...others(owners).map((member) => member.userId), null]
}

export const ALL_OWNERS = 'all'

export type OwnerFilter = OwnerId | typeof ALL_OWNERS
