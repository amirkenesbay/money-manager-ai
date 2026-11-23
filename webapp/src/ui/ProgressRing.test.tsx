import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ProgressRing } from './ProgressRing'

const SIZE = 44
const STROKE = 6

describe('ProgressRing', () => {
  it('draws the share of the circle and renders children inside', () => {
    const { container } = render(<ProgressRing share={0.5} size={SIZE} stroke={STROKE} strokeClassName="stroke-accent" trackClassName="stroke-line"><b>inside</b></ProgressRing>)
    const [, arc] = container.querySelectorAll('circle')
    const [filled, length] = (arc.getAttribute('stroke-dasharray') ?? '').split(' ').map(Number)

    expect(filled / length).toBeCloseTo(0.5)
    expect(screen.getByText('inside')).toBeInTheDocument()
  })

  it('clamps a share past the whole circle', () => {
    const { container } = render(<ProgressRing share={1.7} size={SIZE} stroke={STROKE} strokeClassName="stroke-accent" trackClassName="stroke-line" />)
    const [filled, length] = (container.querySelectorAll('circle')[1].getAttribute('stroke-dasharray') ?? '').split(' ').map(Number)

    expect(filled).toBeCloseTo(length)
  })
})
