import { forwardRef, type ReactNode, useEffect } from 'react'

type Props = Record<string, unknown>

const MOTION_ONLY = ['children', 'disableDrag', 'scrollClassName', 'disableScroll', 'scrollRef', 'unstyled', 'onTap']

const domProps = (props: Props) => Object.fromEntries(Object.entries(props).filter(([key]) => !MOTION_ONLY.includes(key)))

const Part = forwardRef<HTMLDivElement, Props>((props, ref) => <div ref={ref} {...domProps(props)}>{props.children as ReactNode}</div>)

const Backdrop = forwardRef<HTMLButtonElement, Props>((props, ref) => (
  <button type="button" ref={ref} onClick={props.onTap as () => void} {...domProps(props)} />
))

export function Sheet({ isOpen, onCloseEnd, children }: { isOpen: boolean; onCloseEnd?: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!isOpen) onCloseEnd?.()
  }, [isOpen, onCloseEnd])
  return isOpen ? <>{children}</> : null
}

Sheet.Container = Part
Sheet.Header = Part
Sheet.Content = Part
Sheet.Backdrop = Backdrop
