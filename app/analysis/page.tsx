'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { PullToRefresh } from '@/components/pull-to-refresh'
import { BottomNav, useDismissOnTab } from '@/components/bottom-nav'
import { TopToolbar } from '@/components/top-toolbar'
import { AddTransactionModal } from '@/components/add-transaction-modal'
import { getTransactions, getCategories, type Transaction, type Category } from '@/lib/api'
import { AnalysisTrend } from '@/components/analysis-trend'
import { HistorySearchPanel } from '@/components/history-sections'
import { AnalysisLoadingSkeleton } from '@/components/page-loading-skeletons'

export default function AnalysisPage() {
  const router = useRouter()
  const [modalOpen, setModalOpen] = useState(false)
  const [editTx, setEditTx] = useState<Transaction | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [initialLoading, setInitialLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [searchMode, setSearchMode] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  useDismissOnTab('/analysis', () => {
    setSearchMode(false)
    setSearchQuery('')
    setModalOpen(false)
    setEditTx(null)
  })

  const loadData = useCallback(async () => {
    setLoadError(false)
    try {
      const [cats, all] = await Promise.all([getCategories(), getTransactions({})])
      setCategories(cats)
      setTransactions(all.sort((a, b) => {
        const dateDiff = new Date(b.date).getTime() - new Date(a.date).getTime()
        return dateDiff !== 0 ? dateDiff : new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      }))
    } catch { setLoadError(true) }
    finally { setInitialLoading(false) }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const searchResults = searchQuery.trim()
    ? transactions.filter(t => {
        const cat = t.category as Category | undefined
        const q = searchQuery.toLowerCase()
        return (cat?.name || '').toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q) ||
          t.amount.toString().includes(q)
      })
    : []

  return (
    <PullToRefresh className="min-h-dvh bg-background pb-32" onRefresh={loadData} disabled>
      <>
        <TopToolbar
          onSearch={() => { setSearchMode(v => !v); setSearchQuery('') }}
          onSettings={() => router.push('/settings')}
        />

        {searchMode ? (
          <HistorySearchPanel
            searchQuery={searchQuery}
            searchResults={searchResults}
            categories={categories}
            onChangeQuery={setSearchQuery}
            onClearQuery={() => setSearchQuery('')}
            onClose={() => { setSearchMode(false); setSearchQuery('') }}
            onSelectTransaction={(tx) => { setEditTx(tx); setModalOpen(true) }}
          />
        ) : (
          <div className="px-5">
            {initialLoading ? <AnalysisLoadingSkeleton /> : loadError ? (
              <div className="rounded-[22px] bg-surface p-5 text-center">
                <p className="mb-3 text-[14px]">내역을 불러오지 못했어요</p>
                <button onClick={loadData} className="rounded-full bg-accent-blue px-4 py-2 text-white">다시 시도</button>
              </div>
            ) : <AnalysisTrend transactions={transactions} categories={categories}
              onSelectTransaction={tx => { setEditTx(tx); setModalOpen(true) }} />}

          </div>
        )}

        <BottomNav onAdd={() => { setEditTx(null); setModalOpen(true) }} />

        <AddTransactionModal
          open={modalOpen}
          onClose={() => {
            loadData()
            setModalOpen(false)
            setEditTx(null)
          }}
          onSave={() => {
            loadData()
            setModalOpen(false)
            setEditTx(null)
          }}
          editTransaction={editTx}
        />
      </>
    </PullToRefresh>
  )
}
