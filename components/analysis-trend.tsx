'use client'

import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { MonthlyBarChart } from '@/components/monthly-bar-chart'
import type { Category, Transaction } from '@/lib/api'
import { getAnalysisTrend } from '@/lib/analysis-trend'

const types = { expense: '지출', income: '수입', savings: '저축' } as const
const colors = { expense: '#5865F2', income: '#2dd4bf', savings: '#A855F7' }
const won = (value: number) => `₩${value.toLocaleString()}`
function differenceLabel(value: number) {
  return value === 0 ? '변동 없음' : `${value > 0 ? '↑' : '↓'} ${won(Math.abs(value))}`
}

function CategoryPill({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return <button type="button" aria-pressed={selected} onClick={onClick}
    className={`shrink-0 rounded-full px-4 py-2.5 text-[14px] font-semibold transition-colors ${selected ? 'bg-accent-blue text-white' : 'bg-surface text-muted-foreground'}`}>{label}</button>
}

export function AnalysisTrend({ transactions, categories, onSelectTransaction }: {
  transactions: Transaction[]; categories: Category[]; onSelectTransaction: (tx: Transaction) => void
}) {
  const [now] = useState(() => new Date())
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [type, setType] = useState<Transaction['type']>('expense')
  const [parentId, setParentId] = useState<string | null>(null)
  const [childId, setChildId] = useState<string | null>(null)
  const parents = categories.filter(c => c.type === type && !c.parent_id)
  const children = categories.filter(c => c.type === type && c.parent_id === parentId)
  const parent = parents.find(c => c.id === parentId)
  const child = categories.find(c => c.id === childId)
  const years = [...new Set([now.getFullYear(), ...transactions.map(tx => Number(tx.date.slice(0, 4)))])].sort((a, b) => b - a)
  const trend = getAnalysisTrend(transactions, categories, type, year, month, parentId, childId, now)
  const label = child?.name ?? parent?.name ?? `전체 ${types[type]}`
  const comparisonLabel = trend.currentMonth ? `전월 ${Math.min(now.getDate(), new Date(year, month - 1, 0).getDate())}일까지 대비` : '전월 대비'
  const hasDirect = parentId && transactions.some(tx => tx.type === type && tx.category_id === parentId)

  return <>
    <div className="mt-1 mb-5 flex items-center justify-between gap-3">
      <label className="relative flex items-center gap-1 cursor-pointer">
        <span className="text-[30px] font-bold tracking-[-1px]">{types[type]}</span>
        <ChevronDown size={16} className="text-black/20 dark:text-white/20" />
        <select aria-label="내역 종류 선택" value={type} onChange={e => {
          setType(e.target.value as Transaction['type']); setParentId(null); setChildId(null)
        }} className="absolute inset-0 h-full w-full opacity-0">
          {Object.entries(types).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select>
      </label>
      <label className="relative flex items-center gap-2 rounded-full bg-surface px-4 py-2.5 cursor-pointer">
        <span className="text-[15px] font-semibold">{year}년</span>
        <ChevronDown size={14} className="text-muted-foreground" />
        <select aria-label="연도 선택" value={year} onChange={e => {
          const next = Number(e.target.value); setYear(next); setMonth(next === now.getFullYear() ? now.getMonth() + 1 : 12)
        }} className="absolute inset-0 h-full w-full opacity-0">
          {years.map(y => <option key={y} value={y}>{y}년</option>)}
        </select>
      </label>
    </div>
    <div aria-label="카테고리 선택" className="flex gap-2 overflow-x-auto scrollbar-hide pb-3">
      <CategoryPill label="전체" selected={!parentId} onClick={() => { setParentId(null); setChildId(null) }} />
      {parents.map(c => <CategoryPill key={c.id} label={c.name} selected={parentId === c.id} onClick={() => { setParentId(c.id); setChildId(null) }} />)}
    </div>
    {parent && children.length > 0 ? <div aria-label="세부 카테고리 선택" className="flex gap-2 overflow-x-auto scrollbar-hide pb-4">
      <CategoryPill label={`${parent.name} 전체`} selected={!childId} onClick={() => setChildId(null)} />
      {children.map(c => <CategoryPill key={c.id} label={c.name} selected={childId === c.id} onClick={() => setChildId(c.id)} />)}
      {hasDirect ? <CategoryPill label="직접 입력" selected={childId === parentId} onClick={() => setChildId(parentId)} /> : null}
    </div> : null}
    <div className="flex items-center justify-between gap-3 px-1 pt-1 pb-3 text-[13px] text-muted-foreground">
      <span className="truncate">{label} · {year}년 합계</span><span className="shrink-0 font-semibold tabular-nums">{won(trend.yearTotal)}</span>
    </div>
    <MonthlyBarChart key={year} data={trend.data} selectedMonth={month} onSelectMonth={setMonth} showZero
      label={label} color={colors[type]} maxHeight={150}
      comparisonText={() => `${comparisonLabel} ${differenceLabel(trend.difference)}`} />
    <p className="mb-5 px-1 text-[12px] text-muted-foreground">그래프의 월을 누르면 아래 내역이 바뀌어요.{trend.currentMonth ? ` 이번 달은 ${now.getDate()}일까지 집계했어요.` : ''}</p>
    {!childId ? <section aria-label="카테고리별 금액과 증감" className="mb-5 rounded-[22px] bg-surface px-4">
      <h2 className="py-4 text-[15px] font-semibold">{month}월 {parent ? '세부 항목' : '카테고리별 금액'}</h2>
      {trend.rows.length === 0 ? <p className="pb-5 text-[14px] text-muted-foreground">이 달에는 내역이 없어요</p> : trend.rows.map(row => <button key={row.id} type="button"
        onClick={() => { if (parentId) setChildId(row.id); else { setParentId(row.id); setChildId(null) } }}
        className="flex w-full items-center justify-between gap-3 border-t border-foreground/10 py-4 text-left">
        <span className="min-w-0 truncate text-[14px] font-medium">{row.label}</span>
        <span className="flex shrink-0 items-center gap-3"><span className="text-right">
          <span className="block text-[15px] font-semibold tabular-nums">{won(row.total)}</span>
          <span className={`mt-1 block text-[12px] tabular-nums ${row.difference > 0 ? 'text-accent-coral' : row.difference < 0 ? 'text-[#14b8a6]' : 'text-muted-foreground'}`}>{differenceLabel(row.difference)}</span>
        </span><ChevronRight size={14} className="text-muted-foreground" /></span>
      </button>)}
      {trend.rows.length > 0 ? <p className="pb-4 text-[12px] text-muted-foreground">{comparisonLabel} · 변화 금액이 큰 순서</p> : null}
    </section> : null}
    <section aria-label="실제 거래 내역" className="rounded-[22px] bg-surface px-4 mb-4">
      <h2 className="py-4 text-[15px] font-semibold">{month}월 {label} 내역 <span className="ml-1 text-muted-foreground">{trend.monthTxs.length}건</span></h2>
      {trend.monthTxs.length === 0 ? <p className="pb-5 text-[14px] text-muted-foreground">이 달에는 내역이 없어요</p> : trend.monthTxs.map(tx => <button key={tx.id} type="button" onClick={() => onSelectTransaction(tx)}
        className="flex w-full items-center justify-between gap-3 border-t border-foreground/10 py-4 text-left">
        <span className="min-w-0"><span className="block truncate text-[14px]">{tx.description || categories.find(c => c.id === tx.category_id)?.name || '미분류'}</span>
          <span className="mt-1 block text-[12px] text-muted-foreground">{Number(tx.date.slice(5, 7))}월 {Number(tx.date.slice(8, 10))}일 · {categories.find(c => c.id === tx.category_id)?.name || '미분류'}</span></span>
        <span className="shrink-0 text-[14px] font-semibold tabular-nums">{won(tx.amount)}</span>
      </button>)}
    </section>
  </>
}
