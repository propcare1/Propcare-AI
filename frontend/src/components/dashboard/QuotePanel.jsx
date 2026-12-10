import { useState } from 'react'
import { AlertTriangle, Check, Plus, WifiOff, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const QUOTE_FILTERS = ['All', 'Alerts', 'Pending']

function formatPkr(amount) {
  if (amount === null || amount === undefined) return '-'
  return `PKR ${Number(amount).toLocaleString('en-PK')}`
}

export function QuotePanel({ quotes, tickets, isLiveDb, onDecision, onAddQuote }) {
  const [filter, setFilter] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorText, setErrorText] = useState('')
  const [form, setForm] = useState({
    ticket_id: '',
    contractor_name: '',
    quoted_amount_pkr: '',
    market_benchmark_pkr: '',
    ai_justification: '',
  })

  const filteredQuotes = quotes.filter((quote) => {
    const isAlert = Boolean(quote.is_overcharged_alert || Number(quote.variance_percent) > 20)
    if (filter === 'Alerts') return isAlert
    if (filter === 'Pending') return quote.approval_status === 'Pending'
    return true
  })

  async function handleSubmit(e) {
    e.preventDefault()
    const targetTicketId = form.ticket_id || tickets?.[0]?.ticket_id
    if (!targetTicketId || !form.contractor_name.trim() || !form.quoted_amount_pkr) return

    setErrorText('')
    setSubmitting(true)
    try {
      await onAddQuote({
        ticket_id: targetTicketId,
        contractor_name: form.contractor_name,
        quoted_amount_pkr: form.quoted_amount_pkr,
        market_benchmark_pkr: form.market_benchmark_pkr || form.quoted_amount_pkr,
        ai_justification: form.ai_justification,
      })
      setForm({
        ticket_id: '',
        contractor_name: '',
        quoted_amount_pkr: '',
        market_benchmark_pkr: '',
        ai_justification: '',
      })
      setShowForm(false)
    } catch {
      setErrorText('Could not save contractor quote.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card className="flex flex-col border-slate-200">
      <CardHeader className="gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <CardTitle>Quote &amp; Overcharge Audit</CardTitle>
          <Badge variant="default">{filteredQuotes.length}</Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-md border border-slate-200 bg-[#F4F7FB] p-0.5">
            {QUOTE_FILTERS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={cn(
                  'rounded px-2 py-1 text-xs font-medium transition-colors cursor-pointer',
                  filter === item
                    ? 'bg-white text-[#0B1E4D] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1E4D]'
                )}
              >
                {item}
              </button>
            ))}
          </div>

          {onAddQuote && (
            <Button
              size="sm"
              disabled={!isLiveDb || !tickets || tickets.length === 0}
              onClick={() => setShowForm((prev) => !prev)}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Quote
            </Button>
          )}
        </div>
      </CardHeader>

      {showForm && (
        <CardContent className="border-b border-slate-100 bg-[#F4F7FB]/70 p-4">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <select
              value={form.ticket_id || tickets?.[0]?.ticket_id || ''}
              onChange={(e) => setForm({ ...form, ticket_id: e.target.value })}
              className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-sky-600 focus:outline-none"
            >
              {(tickets || []).map((t) => (
                <option key={t.ticket_id} value={t.ticket_id}>
                  Ticket #{t.ticket_id} ({t.category})
                </option>
              ))}
            </select>

            <input
              type="text"
              required
              placeholder="Contractor name"
              value={form.contractor_name}
              onChange={(e) => setForm({ ...form, contractor_name: e.target.value })}
              className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-sky-600 focus:outline-none"
            />

            <input
              type="number"
              required
              min="0"
              placeholder="Quoted amount (PKR)"
              value={form.quoted_amount_pkr}
              onChange={(e) => setForm({ ...form, quoted_amount_pkr: e.target.value })}
              className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-sky-600 focus:outline-none"
            />

            <input
              type="number"
              required
              min="0"
              placeholder="Market benchmark (PKR)"
              value={form.market_benchmark_pkr}
              onChange={(e) => setForm({ ...form, market_benchmark_pkr: e.target.value })}
              className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-sky-600 focus:outline-none"
            />

            <input
              type="text"
              placeholder="Price breakdown or AI note"
              value={form.ai_justification}
              onChange={(e) => setForm({ ...form, ai_justification: e.target.value })}
              className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-sky-600 focus:outline-none sm:col-span-2"
            />

            <Button type="submit" size="md" disabled={submitting} className="sm:col-span-2">
              {submitting ? 'Checking Variance...' : 'Run Overcharge Check & Save'}
            </Button>
          </form>
          {errorText && <p className="mt-2 text-xs text-red-600">{errorText}</p>}
        </CardContent>
      )}

      <CardContent className="space-y-3 p-4">
        {filteredQuotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-[#F4F7FB]/70 py-8 text-xs text-slate-500">
            {!isLiveDb ? (
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                Waiting for Supabase connection
              </span>
            ) : (
              'No contractor quotes in database'
            )}
          </div>
        ) : (
          filteredQuotes.map((quote) => {
            const variance = Number(quote.variance_percent || 0)
            const isOvercharged = Boolean(quote.is_overcharged_alert || variance > 20)
            const statusVariant =
              quote.approval_status === 'Approved'
                ? 'success'
                : quote.approval_status === 'Rejected'
                  ? 'danger'
                  : 'warning'

            return (
              <div
                key={quote.quote_id}
                className={cn(
                  'rounded-lg border p-3.5 transition-colors',
                  isOvercharged ? 'border-red-200 bg-red-50/35' : 'border-slate-200 bg-white'
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#0B1E4D]">
                      {quote.contractor_name}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      #{quote.ticket_id}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isOvercharged && (
                      <Badge variant="alert">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        OVERCHARGE ALERT
                      </Badge>
                    )}
                    <Badge variant={statusVariant}>{quote.approval_status}</Badge>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 rounded-md border border-slate-200/80 bg-white px-3 py-2 text-xs">
                  <div>
                    <div className="text-[11px] text-slate-500">Quoted</div>
                    <div className="font-semibold text-[#0B1E4D] tabular-nums">
                      {formatPkr(quote.quoted_amount_pkr)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Benchmark</div>
                    <div className="font-semibold text-[#0284C7] tabular-nums">
                      {formatPkr(quote.market_benchmark_pkr)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Variance</div>
                    <div
                      className={cn(
                        'font-semibold tabular-nums',
                        isOvercharged ? 'text-red-700' : 'text-emerald-700'
                      )}
                    >
                      {variance > 0 ? `+${variance.toFixed(0)}%` : `${variance.toFixed(0)}%`}
                    </div>
                  </div>
                </div>

                {quote.ai_justification && (
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                    {quote.ai_justification}
                  </p>
                )}

                <div className="mt-3 flex items-center justify-end gap-2">
                  <Button
                    variant="reject"
                    size="sm"
                    disabled={quote.approval_status === 'Rejected'}
                    onClick={() => onDecision(quote.quote_id, 'Rejected')}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Reject
                  </Button>
                  <Button
                    variant="approve"
                    size="sm"
                    disabled={quote.approval_status === 'Approved'}
                    onClick={() => onDecision(quote.quote_id, 'Approved')}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Approve
                  </Button>
                </div>
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}
