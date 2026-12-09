const SHORT_SCREENS: ReadonlyArray<[attribute: string, maxHeight: number]> = [
  ['data-short', 760],
  ['data-shorter', 700],
  ['data-compact', 680],
]

export function followScreenSize(): void {
  let tallest = 0
  const mark = () => {
    tallest = Math.max(tallest, window.innerHeight)
    for (const [attribute, maxHeight] of SHORT_SCREENS) document.documentElement.toggleAttribute(attribute, tallest <= maxHeight)
  }
  mark()
  window.addEventListener('resize', mark)
}
