import type { Operation } from '../api/types'

export type HomeDrag =
  | { kind: 'operation'; operation: Operation; subtitle: string }
  | { kind: 'bank'; bank: string; tint: string; balance: number }

export interface BankDrop {
  bank: string
}

export const operationDragId = (operationId: string) => `op:${operationId}`

export const bankDragId = (bank: string) => `bank:${bank}`

export const dockDropId = (bank: string) => `dock:${bank}`
