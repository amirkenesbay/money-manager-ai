import type { Screen } from 'e2e'
import { ru } from '../src/i18n/ru.ts'

export async function openCategorySheet(screen: Screen) {
  await screen.getByRole('button', new RegExp(`^${ru.categoryLabel}:`)).tap()
  return screen.getByRole('dialog', ru.categoryLabel)
}

export async function openNewCategorySheet(screen: Screen) {
  const picker = await openCategorySheet(screen)
  await picker.getByRole('button', ru.addCategory).tap()
  return screen.getByRole('dialog', ru.newCategoryTitle)
}
