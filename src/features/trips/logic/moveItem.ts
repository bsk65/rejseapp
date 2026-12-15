/** Bytter punktet på plads `index` med naboen (`step` -1 = op, 1 = ned). Uændret ved enderne. */
export function moveItem<T>(items: T[], index: number, step: -1 | 1): T[] {
  const target = index + step
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) return items
  const moved = [...items]
  ;[moved[index], moved[target]] = [moved[target], moved[index]]
  return moved
}
