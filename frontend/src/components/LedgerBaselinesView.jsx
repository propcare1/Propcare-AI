import { useState } from 'react'
import { AlertTriangle, Camera, CheckCircle2, Plus, Wallet } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const RENT_STYLES = {
  PAID: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  PENDING: 'border-amber-200 bg-amber-50 text-amber-800',
  UNPAID: 'border-red-200 bg-red-50 text-red-700',
}

export function LedgerBaselinesView({
  properties,
  rentRecords,
  baselines,
  isLiveDb,
  onRentStatusChange,
  onAddRentRecord,
}) {
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    property_id: '',
    tenant_name: '',
    billing_month: 'December 2026',
    amount_pkr: '',
    status: 'PENDING',
  })

  const propertyMap = new Map(properties.map((p) => [p.property_id, p]))
  const collectedPkr = rentRecords
    .filter((r) => r.status === 'PAID')
    .reduce((sum, r) => sum + Number(r.amount_pkr || 0), 0)

  async function handleSubmit(e) {
    e.preventDefault()
    const targetPropertyId = form.property_id || properties[0]?.property_id
    if (!targetPropertyId || !form.tenant_name.trim() || !form.amount_pkr) return

    setSubmitting(true)
    try {
      await onAddRentRecord({
        property_id: targetPropertyId,
        tenant_name: form.tenant_name,
        billing_month: form.billing_month.trim(),
        amount_pkr: form.amount_pkr,
        status: form.status,
      })
      setForm({
        property_id: '',
        tenant_name: '',
        billing_month: 'December 2026',
        amount_pkr: '',
        status: 'PENDING',
      })
      setShowForm(false)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      <Card className="border-slate-200">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 py-3.5">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-[#0284C7]" aria-hidden="true" />
            <CardTitle id="rent-ledger-title">Monthly Rent Ledger</CardTitle>
            <Badge variant="success">
              Collected: PKR {collectedPkr.toLocaleString('en-PK')}
            </Badge>
          </div>

          <Button
            size="sm"
            disabled={!isLiveDb || properties.length === 0}
            onClick={() => setShowForm((prev) => !prev)}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Log Rent Entry
          </Button>
        </CardHeader>

        {showForm && (
          <CardContent className="border-b border-slate-100 bg-[#F4F7FB]/70">
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
              <select
                value={form.property_id || properties[0]?.property_id || ''}
                onChange={(e) => setForm({ ...form, property_id: e.target.value })}
                className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-sky-600 focus:outline-none"
              >
                {properties.map((p) => (
                  <option key={p.property_id} value={p.property_id}>
                    {p.unit_number} - {p.title}
                  </option>
                ))}
              </select>

              <input
                type="text"
                required
                placeholder="Tenant name"
                value={form.tenant_name}
                onChange={(e) => setForm({ ...form, tenant_name: e.target.value })}
                className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-sky-600 focus:outline-none"
              />

              <input
                type="text"
                required
                placeholder="Billing month"
                value={form.billing_month}
                onChange={(e) => setForm({ ...form, billing_month: e.target.value })}
                className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-sky-600 focus:outline-none"
              />

              <input
                type="number"
                required
                min="0"
                placeholder="Rent (PKR)"
                value={form.amount_pkr}
                onChange={(e) => setForm({ ...form, amount_pkr: e.target.value })}
                className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-sky-600 focus:outline-none"
              />

              <Button type="submit" size="md" disabled={submitting}>
                {submitting ? 'Saving' : 'Save Entry'}
              </Button>
            </form>
          </CardContent>
        )}

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="rent-ledger-title"
          className="table-scroll-region"
        >
          <table className="ops-table text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                <th scope="col" className="px-4 py-2.5">Unit</th>
                <th scope="col" className="px-4 py-2.5">Tenant</th>
                <th scope="col" className="px-4 py-2.5">Month</th>
                <th scope="col" className="px-4 py-2.5 text-right">Amount</th>
                <th scope="col" className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rentRecords.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-500">
                    No monthly rent records logged yet.
                  </td>
                </tr>
              ) : (
                rentRecords.map((row) => {
                  const prop = propertyMap.get(row.property_id)
                  return (
                    <tr key={row.rent_id} className="hover:bg-[#F4F7FB]/60">
                      <td data-label="Unit" className="px-4 py-3 font-medium text-[#0B1E4D]">
                        {prop ? `${prop.unit_number} · ${prop.title}` : `Property #${row.property_id}`}
                      </td>
                      <td data-label="Tenant" className="px-4 py-3 text-slate-700">
                        {row.tenant_name}
                      </td>
                      <td data-label="Month" className="px-4 py-3 text-slate-600">
                        {row.billing_month}
                      </td>
                      <td
                        data-label="Amount"
                        className="px-4 py-3 text-right font-semibold text-[#0B1E4D] tabular-nums"
                      >
                        PKR {Number(row.amount_pkr).toLocaleString('en-PK')}
                      </td>
                      <td data-label="Status" className="px-4 py-3">
                        <select
                          aria-label={`Rent status for ${row.tenant_name}`}
                          value={row.status}
                          onChange={(e) => onRentStatusChange(row.rent_id, e.target.value)}
                          className={cn(
                            'rounded-md border px-2 py-1 text-xs font-medium cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-600',
                            RENT_STYLES[row.status] || 'border-slate-200 bg-white'
                          )}
                        >
                          <option value="PAID">PAID</option>
                          <option value="PENDING">PENDING</option>
                          <option value="UNPAID">UNPAID</option>
                        </select>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="border-slate-200">
        <CardHeader className="flex-row items-center justify-between py-3.5">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-[#0284C7]" aria-hidden="true" />
            <CardTitle>Room Condition Baselines (pgvector)</CardTitle>
            <Badge variant="default">{baselines.length}</Badge>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 p-4 md:grid-cols-3">
          {baselines.length === 0 ? (
            <div className="col-span-full rounded-lg border border-dashed border-slate-200 bg-[#F4F7FB]/70 py-8 text-center text-xs text-slate-500">
              No room condition snapshots stored yet.
            </div>
          ) : (
            baselines.map((item) => {
              const prop = propertyMap.get(item.property_id)
              const scorePct =
                item.similarity_score !== null && item.similarity_score !== undefined
                  ? Math.round(Number(item.similarity_score) * 100)
                  : 100

              return (
                <div
                  key={item.baseline_id}
                  className={cn(
                    'rounded-lg border p-3.5',
                    item.damage_flag ? 'border-red-200 bg-red-50/35' : 'border-slate-200 bg-white'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-[#0B1E4D]">
                        {prop ? prop.unit_number : `Unit #${item.property_id}`}
                      </div>
                      <div className="text-[11px] text-slate-500 uppercase">
                        {item.inspection_type}
                      </div>
                    </div>

                    {item.damage_flag ? (
                      <Badge variant="alert">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        Damage Flag
                      </Badge>
                    ) : (
                      <Badge variant="success">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Intact
                      </Badge>
                    )}
                  </div>

                  <div className="mt-3 text-xs text-slate-600 truncate">{item.image_url}</div>

                  <div className="mt-3 space-y-1">
                    <div className="flex justify-between text-[11px] font-medium">
                      <span className="text-slate-500">Cosine Similarity</span>
                      <span className="font-mono text-[#0B1E4D]">{scorePct}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={cn(
                          'h-full rounded-full',
                          item.damage_flag ? 'bg-red-600' : 'bg-[#0284C7]'
                        )}
                        style={{ width: `${scorePct}%` }}
                      />
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>
    </div>
  )
}
