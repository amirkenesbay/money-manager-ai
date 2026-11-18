import { useState } from 'react'
import { serverMessage } from '../api/client'
import type { Group } from '../api/types'
import { activateGroup } from '../groups/groupsApi'
import type { GroupActions } from '../groups/GroupsScreen'
import { strings } from '../strings'

export function useGroupList(initialGroups: Group[], initialGroupId: string, refresh: () => void) {
  const [groups, setGroups] = useState(initialGroups)
  const [groupId, setGroupId] = useState(initialGroupId)
  const [switchError, setSwitchError] = useState<string | null>(null)

  const activate = async (target: Group): Promise<boolean> => {
    setSwitchError(null)
    try {
      await activateGroup(target.id)
      setGroupId(target.id)
      setGroups((list) => list.map((candidate) => ({ ...candidate, isActive: candidate.id === target.id })))
      return true
    } catch (error) {
      setSwitchError(serverMessage(error) ?? strings.groupSwitchFailed)
      return false
    }
  }

  const actions: GroupActions = {
    created: (created) => {
      setGroups((list) => [...list.map((candidate) => ({ ...candidate, isActive: false })), { ...created, isActive: true }])
      setGroupId(created.id)
      refresh()
    },
    updated: (updated) => {
      setGroups((list) => list.map((candidate) => (candidate.id === updated.id ? { ...updated, isActive: candidate.isActive } : candidate)))
      refresh()
    },
    deleted: (deleted) => {
      const remaining = groups.filter((candidate) => candidate.id !== deleted.id)
      setGroups(remaining)
      const fallback = remaining.find((candidate) => candidate.type === 'PERSONAL') ?? remaining[0]
      if (deleted.id === groupId && fallback) void activate(fallback)
      refresh()
    },
    activate,
  }

  const switchTo = (nextGroupId: string) => {
    const target = groups.find((candidate) => candidate.id === nextGroupId)
    if (target) void activate(target)
  }

  return { groups, groupId, group: groups.find((candidate) => candidate.id === groupId), switchError, actions, switchTo }
}
