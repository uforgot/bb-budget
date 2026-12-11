'use client'

import { useLayoutEffect, useRef, useState } from 'react'

interface MonthData {
  month: number
  value: number
  isFuture: boolean
}

interface MonthlyBarChartProps {
  data: MonthData[]
  selectedMonth?: number
  onSelectMonth?: (month: number) => void
  showZero?: boolean
  signed?: boolean
  label: string
  color?: string
  avgValue?: number
  avgLabel?: string
  headerRight?: React.ReactNode
  topSlot?: React.ReactNode
  flatTop?: boolean
  className?: string
  maxHeight?: number
  comparisonText?: (selectedValue: number) => string | null
}

export function MonthlyBarChart({ data, signed = false, label, color = '#CF6679', avgValue, avgLabel = '월 평균', headerRight, topSlot, flatTop = false, className = '', maxHeight = 120, comparisonText, selectedMonth: controlledMonth, onSelectMonth, showZero = false }: MonthlyBarChartProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const today = new Date()
  const [internalMonth, setInternalMonth] = useState(today.getMonth() + 1)
  const selectedMonth = controlledMonth ?? internalMonth

  const BAR_W = 28
  const BAR_GAP = 16
  const ITEM_W = BAR_W + BAR_GAP
  const MAX_H = maxHeight
  const LABEL_H = 24
  const TOP_PAD = 8 // border-radius 잘림 방지용 상단 여백

  const focusMonth = controlledMonth ?? today.getMonth() + 1
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const align = () => {
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth)
      el.scrollLeft = focusMonth <= 6 ? 0 : Math.min((focusMonth - 1) * ITEM_W, maxScroll)
    }
    align()
    const observer = new ResizeObserver(align)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ITEM_W, focusMonth])

  const maxValue = Math.max(...data.filter(d => !d.isFuture).map(d => d.value), 1)
  const minValue = signed ? Math.min(...data.filter(d => !d.isFuture).map(d => d.value), 0) : 0
  const valueRange = maxValue - minValue
  const zeroTop = (maxValue / valueRange) * MAX_H
  const selectedData = data.find(d => d.month === selectedMonth)

  return (
    <div className={`mb-4 bg-surface rounded-b-[22px] ${flatTop || topSlot ? 'rounded-t-none' : 'rounded-t-[22px]'} ${className}`}>
      {topSlot ? (
        <div className="px-4 pt-4">
          {topSlot}
        </div>
      ) : null}
      <div className="px-4 pt-5 pb-6">
        {/* 헤더 */}
      <div className="relative mb-5">
        {headerRight ? (
          <div className="absolute top-0 right-0 z-10">
            {headerRight}
          </div>
        ) : null}
        <div className={headerRight ? 'pr-28' : ''}>
          <p className="text-[14px] font-semibold text-foreground mb-[0px]">
            {selectedData ? `${selectedData.month}월 ${label}` : label}
          </p>
          <p className="text-[24px] font-bold tabular-nums leading-tight mt-0" style={{ letterSpacing: '-1px', color }}>
            {selectedData && !selectedData.isFuture && (showZero || signed || selectedData.value > 0)
              ? `₩${selectedData.value.toLocaleString()}`
              : '—'}
          </p>
          {selectedData && !selectedData.isFuture && (showZero || signed || selectedData.value > 0) && comparisonText && (
            <p className="text-[13px] font-medium mt-1 whitespace-nowrap text-gray-500 dark:text-gray-500">
              {comparisonText(selectedData.value)}
            </p>
          )}
          {selectedData && !selectedData.isFuture && (showZero || signed || selectedData.value > 0) && !comparisonText && avgValue != null && (signed || avgValue > 0) && (() => {
            const diff = selectedData.value - avgValue
            if (diff === 0) return null
            const isOver = diff > 0
            const toMan = (v: number) => `${Math.round(v / 10000).toLocaleString()}만 원`
            return (
              <p className="text-[13px] font-medium mt-1 whitespace-nowrap text-gray-500 dark:text-gray-500">
                {avgLabel} {toMan(avgValue)} 대비 {isOver ? '↑' : '↓'}{toMan(Math.abs(diff))}
              </p>
            )
          })()}
        </div>
      </div>

        {/* 바 그래프 */}
        <div ref={scrollRef} className="overflow-x-auto overflow-y-hidden scrollbar-hide w-full">
        <div className="flex items-end" style={{ height: MAX_H + LABEL_H + 8 + TOP_PAD, paddingTop: TOP_PAD, width: ITEM_W * 12 }}>
          {data.map(d => {
            const isSelected = d.month === selectedMonth
            const hasValue = !d.isFuture && (signed ? d.value !== 0 : d.value > 0)
            const barH = d.isFuture
              ? 6
              : hasValue
                ? Math.max(6, Math.round((Math.abs(d.value) / valueRange) * MAX_H))
                : 0
            const barColor = d.isFuture
              ? 'rgba(255,255,255,0.08)'
              : isSelected ? color : 'var(--bar-muted-color)'

            const borderRadius = Math.min(6, Math.max(2, Math.floor(barH / 2)))

            return (
              <button
                type="button"
                aria-label={`${d.month}월 ${label}${d.isFuture ? ' (예정)' : ` ${d.value.toLocaleString()}원`}`}
                aria-pressed={isSelected}
                disabled={d.isFuture}
                key={d.month}
                style={{ width: ITEM_W, flexShrink: 0 }}
                className="flex flex-col items-center justify-end"
                onClick={() => { setInternalMonth(d.month); onSelectMonth?.(d.month) }}
              >
                {signed ? (
                  <div className="relative" style={{ width: ITEM_W, height: MAX_H, marginBottom: 8, flexShrink: 0 }}>
                    <div className="absolute w-full border-t border-foreground/15" style={{ top: zeroTop }} />
                    <div style={{
                      position: 'absolute', left: BAR_GAP / 2, width: BAR_W,
                      top: d.value < 0 && !d.isFuture ? zeroTop : zeroTop - Math.min(barH, zeroTop),
                      height: Math.min(barH, d.value < 0 && !d.isFuture ? MAX_H - zeroTop : zeroTop),
                      backgroundColor: hasValue || d.isFuture ? barColor : 'transparent', borderRadius,
                    }} />
                  </div>
                ) : (
                  <div style={{ width: BAR_W, height: barH, backgroundColor: hasValue || d.isFuture ? barColor : 'transparent', borderRadius, marginBottom: 8, flexShrink: 0 }} />
                )}
                <span style={{
                  fontSize: 10,
                  fontWeight: isSelected ? 600 : 400,
                  color: isSelected ? 'var(--foreground)' : 'var(--bar-label-color)',
                  height: LABEL_H,
                  display: 'flex',
                  alignItems: 'center',
                }}>
                  {d.month}월
                </span>
              </button>
            )
          })}
        </div>
        </div>
      </div>
    </div>
  )
}
