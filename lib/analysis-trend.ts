import type { Category, Transaction } from '@/lib/api'

export function getAnalysisTrend(
  transactions: Transaction[], categories: Category[], type: Transaction['type'],
  year: number, month: number, parentId: string | null, childId: string | null,
  now = new Date(),
) {
  const children = categories.filter(c => c.parent_id === parentId && c.type === type)
  const categoryIds = parentId ? new Set([parentId, ...children.map(c => c.id)]) : null
  const scoped = transactions.filter(tx => tx.type === type &&
    (!categoryIds || categoryIds.has(tx.category_id)) && (!childId || tx.category_id === childId))
  const currentMonth = year === now.getFullYear() && month === now.getMonth() + 1
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const data = Array.from({ length: 12 }, (_, i) => {
    const prefix = `${year}-${String(i + 1).padStart(2, '0')}`
    return {
      month: i + 1,
      value: scoped.filter(tx => tx.date.startsWith(prefix) && tx.date <= today).reduce((sum, tx) => sum + tx.amount, 0),
      isFuture: year > now.getFullYear() || (year === now.getFullYear() && i + 1 > now.getMonth() + 1),
    }
  })
  const previousDate = new Date(year, month - 2, 1)
  const prefix = `${year}-${String(month).padStart(2, '0')}`
  const previousPrefix = `${previousDate.getFullYear()}-${String(previousDate.getMonth() + 1).padStart(2, '0')}`
  // 진행 중인 달은 전월도 같은 일자까지만 비교한다. 짧은 달은 말일까지.
  const previousDay = Math.min(now.getDate(), new Date(year, month - 1, 0).getDate())
  const monthTxs = scoped.filter(tx => tx.date.startsWith(prefix) && tx.date <= today)
  const previousTxs = scoped.filter(tx => tx.date.startsWith(previousPrefix) &&
    (!currentMonth || Number(tx.date.slice(8, 10)) <= previousDay))
  const total = monthTxs.reduce((sum, tx) => sum + tx.amount, 0)
  const previousTotal = previousTxs.reduce((sum, tx) => sum + tx.amount, 0)
  const rows = new Map<string, { id: string; label: string; total: number; previous: number }>()
  const categoryById = new Map(categories.map(c => [c.id, c]))
  const addRow = (tx: Transaction, previous: boolean) => {
    const category = categoryById.get(tx.category_id)
    const id = !parentId && category?.parent_id ? category.parent_id : tx.category_id
    const label = id === parentId ? `${categoryById.get(id)?.name ?? '미분류'} (직접 입력)` : categoryById.get(id)?.name ?? '미분류'
    const row = rows.get(id) ?? { id, label, total: 0, previous: 0 }
    if (previous) row.previous += tx.amount
    else row.total += tx.amount
    rows.set(id, row)
  }
  monthTxs.forEach(tx => addRow(tx, false))
  previousTxs.forEach(tx => addRow(tx, true))
  return {
    data, total, difference: total - previousTotal, currentMonth,
    yearTotal: data.reduce((sum, item) => sum + item.value, 0),
    rows: [...rows.values()].map(row => ({ ...row, difference: row.total - row.previous }))
      .sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference) || b.total - a.total),
    monthTxs,
  }
}
