const BANK_ATTRIBUTE = 'data-drop-bank'
const OVER_ATTRIBUTE = 'data-drop-over'

export const bankDropProps = (bank: string) => ({ [BANK_ATTRIBUTE]: bank })

function bankAt(x: number, y: number): HTMLElement | null {
  for (const element of document.elementsFromPoint(x, y)) {
    const target = element.closest<HTMLElement>(`[${BANK_ATTRIBUTE}]`)
    if (target) return target
  }
  return null
}

export function clearBankOver(): void {
  document.querySelectorAll(`[${BANK_ATTRIBUTE}][${OVER_ATTRIBUTE}]`).forEach((element) => element.removeAttribute(OVER_ATTRIBUTE))
}

export function markBankOver(x: number, y: number, label: (bank: string) => string): void {
  const target = bankAt(x, y)
  if (target?.hasAttribute(OVER_ATTRIBUTE)) return
  clearBankOver()
  const bank = target?.getAttribute(BANK_ATTRIBUTE)
  if (target && bank) target.setAttribute(OVER_ATTRIBUTE, label(bank))
}

export function bankAtPoint(x: number, y: number): string | null {
  clearBankOver()
  return bankAt(x, y)?.getAttribute(BANK_ATTRIBUTE) ?? null
}
