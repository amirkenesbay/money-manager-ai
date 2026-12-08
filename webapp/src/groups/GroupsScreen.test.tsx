import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '../api/client'
import type { Group } from '../api/types'
import { strings } from '../strings'
import { FAMILY_GROUP_ID, group, me } from '../test/fixtures'
import { createGroup, deleteGroup, fetchBans, fetchInvite, fetchMembers, leaveGroup, removeMember } from './groupsApi'
import { type GroupActions, GroupsScreen } from './GroupsScreen'
import { confirmBySlide } from '../test/slide'
import { openExternalLink } from '../telegram/telegramEnv'

vi.mock('./groupsApi', () => ({
  createGroup: vi.fn(),
  updateGroup: vi.fn(),
  deleteGroup: vi.fn(),
  fetchMembers: vi.fn(),
  fetchBans: vi.fn(() => Promise.resolve([])),
  removeMember: vi.fn(),
  leaveGroup: vi.fn(),
  fetchInvite: vi.fn(),
}))
vi.mock('../telegram/telegramEnv', () => ({ openExternalLink: vi.fn(), rawInitData: () => undefined }))

const INVITE_URL = 'https://t.me/moneyManagerAIbot?start=join_ABC'
const personal = group()
const family = group({ id: FAMILY_GROUP_ID, name: 'Семья', type: 'SHARED', isOwner: false, isActive: false, memberCount: 2 })
const notify = vi.fn()
const actions: GroupActions = { created: vi.fn(), updated: vi.fn(), deleted: vi.fn(), activate: vi.fn() }
const renderScreen = (groups: Group[] = [personal, family]) => render(<GroupsScreen me={me()} groups={groups} actions={actions} notify={notify} onBack={vi.fn()} />)

describe('GroupsScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(fetchMembers).mockResolvedValue([
      { userId: 7, name: 'Айгерим', isOwner: true },
      { userId: 42, name: 'Амир', isOwner: false },
    ])
    vi.mocked(fetchInvite).mockResolvedValue({ inviteToken: 'ABC', url: INVITE_URL })
    vi.mocked(fetchBans).mockResolvedValue([])
  })

  it('lists groups with the active mark', () => {
    renderScreen()

    expect(screen.getByText('Личное')).toBeInTheDocument()
    expect(screen.getByText('Семья')).toBeInTheDocument()
    expect(screen.getByText(strings.activeBadge)).toBeInTheDocument()
  })

  it('creates a group with the chosen currency and opens it', async () => {
    const user = userEvent.setup()
    const created = group({ id: 'g-new', name: 'Квартира', type: 'SHARED', currency: 'EUR', isActive: true })
    vi.mocked(createGroup).mockResolvedValue(created)
    renderScreen()

    await user.click(screen.getByRole('button', { name: strings.createGroup }))
    await user.click(screen.getByRole('radio', { name: new RegExp(strings.groupPurposes.flat.name) }))
    expect(await screen.findByDisplayValue(strings.groupPurposes.flat.name)).toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: `${strings.currencyName('EUR')} EUR` })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: new RegExp(strings.currencyFieldLabel) }))
    await user.click(screen.getByRole('radio', { name: `${strings.currencyName('EUR')} EUR` }))
    expect(screen.queryByRole('radio', { name: `${strings.currencyName('EUR')} EUR` })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: new RegExp(`€ ${strings.currencyName('EUR')}`) })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: strings.createGroup }))

    expect(createGroup).toHaveBeenCalledWith(strings.groupPurposes.flat.name, 'EUR')
    expect(actions.created).toHaveBeenCalledWith(created)
    expect(await screen.findByText(strings.groupReadyTitle('Квартира'))).toBeInTheDocument()
  })

  it('clears the name and focuses the field when the group is custom', async () => {
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: strings.createGroup }))
    await user.click(screen.getByRole('radio', { name: new RegExp(strings.groupPurposes.trip.name) }))
    expect(await screen.findByDisplayValue(strings.groupPurposes.trip.name)).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: new RegExp(strings.groupPurposes.custom.name) }))

    const field = screen.getByRole('textbox', { name: strings.nameLabel })
    expect(field).toHaveValue('')
    expect(field).toHaveFocus()
  })

  it('offers the invite link right after creating and shares it', async () => {
    const user = userEvent.setup()
    vi.mocked(createGroup).mockResolvedValue(group({ id: 'g-new', name: 'Поездка', type: 'SHARED' }))
    renderScreen()

    await user.click(screen.getByRole('button', { name: strings.createGroup }))
    await user.type(screen.getByRole('textbox', { name: strings.nameLabel }), 'Поездка')
    await user.click(screen.getByRole('button', { name: strings.createGroup }))
    expect(await screen.findByText(INVITE_URL)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: strings.groupShareInvite }))

    expect(openExternalLink).toHaveBeenCalledWith(expect.stringContaining(encodeURIComponent(INVITE_URL)))
    await user.click(screen.getByRole('button', { name: strings.later }))
    expect(await screen.findByRole('heading', { name: strings.groupsTitle })).toBeInTheDocument()
  })

  it('shows members and the invite link but hides owner actions from a member', async () => {
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: /Семья/ }))

    expect(await screen.findByText('Айгерим')).toBeInTheDocument()
    expect(screen.getByText(strings.ownerMark)).toBeInTheDocument()
    expect(await screen.findByText(INVITE_URL)).toBeInTheDocument()
    expect(screen.getByText(strings.ownerOnlyHint)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: strings.deleteGroup })).not.toBeInTheDocument()
  })

  it('makes a group active from its card', async () => {
    const user = userEvent.setup()
    vi.mocked(actions.activate).mockResolvedValue(true)
    renderScreen()

    await user.click(screen.getByRole('button', { name: /Семья/ }))
    await user.click(screen.getByRole('button', { name: strings.makeActive }))

    expect(actions.activate).toHaveBeenCalledWith(family)
    expect(notify).toHaveBeenCalledWith({ title: strings.groupActivatedToast('Семья'), subject: { kind: 'groups', label: 'Семья', change: 'saved' } })
  })

  it('lets the owner delete a shared group after confirmation', async () => {
    const user = userEvent.setup()
    const owned = { ...family, isOwner: true }
    vi.mocked(deleteGroup).mockResolvedValue(undefined)
    renderScreen([personal, owned])

    await user.click(screen.getByRole('button', { name: /Семья/ }))
    await user.click(screen.getByRole('button', { name: strings.deleteGroup }))
    await confirmBySlide(screen.getByRole('dialog'), strings.deleteGroup)

    expect(deleteGroup).toHaveBeenCalledWith(FAMILY_GROUP_ID)
    expect(actions.deleted).toHaveBeenCalledWith(owned)
  })

  it('lets the owner remove a member and close the invite link for them', async () => {
    const user = userEvent.setup()
    vi.mocked(fetchMembers).mockResolvedValue([
      { userId: 42, name: 'Амир', isOwner: true },
      { userId: 7, name: 'Айгерим', isOwner: false },
    ])
    vi.mocked(removeMember).mockResolvedValue(undefined)
    renderScreen([personal, { ...family, isOwner: true }])

    await user.click(screen.getByRole('button', { name: /Семья/ }))
    await user.click(await screen.findByRole('button', { name: `Айгерим, ${strings.removeMember}` }))
    await user.click(screen.getByRole('switch', { name: strings.banMember }))
    await confirmBySlide(screen.getByRole('dialog'), strings.removeMember)

    expect(removeMember).toHaveBeenCalledWith(FAMILY_GROUP_ID, 7, true)
    expect(notify).toHaveBeenCalledWith({ title: strings.memberBannedToast, subject: { kind: 'groups', label: 'Айгерим', change: 'deleted' } })
    expect(screen.queryByRole('button', { name: `Амир, ${strings.removeMember}` })).not.toBeInTheDocument()
  })

  it('lets a member leave a shared group', async () => {
    const user = userEvent.setup()
    vi.mocked(leaveGroup).mockResolvedValue(undefined)
    renderScreen()

    await user.click(screen.getByRole('button', { name: /Семья/ }))
    expect(screen.queryByRole('button', { name: /Айгерим/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: strings.leaveGroup }))
    await confirmBySlide(screen.getByRole('dialog'), strings.leaveGroup)

    expect(leaveGroup).toHaveBeenCalledWith(FAMILY_GROUP_ID)
    expect(actions.deleted).toHaveBeenCalledWith(family)
  })

  it('never offers to delete the personal group', async () => {
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: /Личное/ }))

    expect(screen.queryByRole('button', { name: strings.deleteGroup })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: strings.renameGroup })).toBeInTheDocument()
  })

  it('shows a duplicate name from the server under the field', async () => {
    const user = userEvent.setup()
    const message = 'Группа «Семья» у вас уже есть.'
    vi.mocked(createGroup).mockRejectedValue(new ApiRequestError(message, 409, { code: 'GROUP_DUPLICATE', message, details: {} }))
    renderScreen()

    await user.click(screen.getByRole('button', { name: strings.createGroup }))
    await user.type(screen.getByRole('textbox', { name: strings.nameLabel }), 'Семья')
    await user.click(screen.getByRole('button', { name: strings.createGroup }))

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
  })
})
