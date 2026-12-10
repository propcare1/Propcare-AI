import { useState } from 'react'
import { Plus, Search, WifiOff } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const STATUS_FILTERS = ['All', 'Open', 'In Progress', 'Resolved']
const CATEGORIES = ['PLUMBING', 'ELECTRICAL', 'CARPENTRY', 'OTHER']
const URGENCIES = ['Low', 'Medium', 'High', 'Critical']

const URGENCY_VARIANTS = {
  Critical: 'danger',
  High: 'warning',
  Medium: 'info',
  Low: 'default',
}

const STATUS_STYLES = {
  Open: 'border-sky-200 bg-sky-50 text-sky-700',
  'In Progress': 'border-blue-200 bg-blue-50 text-[#1D4ED8]',
  Resolved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  Closed: 'border-slate-200 bg-slate-100 text-slate-600',
}

export function TicketFeed({
  tickets,
  properties,
  tenants,
  isLiveDb,
  onStatusChange,
  onAddTicket,
}) {
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorText, setErrorText] = useState('')
  const [form, setForm] = useState({
    property_id: '',
    tenant_id: '',
    tenant_name: '',
    category: 'PLUMBING',
    urgency_level: 'High',
    raw_text: '',
  })

  const propertyMap = new Map(properties.map((p) => [p.property_id, p]))

  const filteredTickets = tickets.filter((ticket) => {
    const matchesStatus = filter === 'All' || ticket.status === filter
    if (!matchesStatus) return false
    if (!query.trim()) return true

    const prop = propertyMap.get(ticket.property_id)
    const haystack = [
      String(ticket.ticket_id),
      ticket.category,
      ticket.raw_text,
      prop?.title || '',
      prop?.unit_number || '',
    ]
      .join(' ')
      .toLowerCase()

    return haystack.includes(query.trim().toLowerCase())
  })

  async function handleSubmit(e) {
    e.preventDefault()
    const targetPropertyId = form.property_id || properties[0]?.property_id
    if (!targetPropertyId || !form.raw_text.trim()) return

    setErrorText('')
    setSubmitting(true)
    try {
      await onAddTicket({
        property_id: targetPropertyId,
        tenant_id: form.tenant_id || undefined,
        tenant_name: form.tenant_id ? undefined : form.tenant_name || 'Walk-in Tenant',
        category: form.category,
        urgency_level: form.urgency_level,
        raw_text: form.raw_text.trim(),
      })
      setForm({
        property_id: '',
        tenant_id: '',
        tenant_name: '',
        category: 'PLUMBING',
        urgency_level: 'High',
        raw_text: '',
      })
      setShowForm(false)
    } catch {
      setErrorText('Could not create ticket. Verify property selection and connection.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card className="flex flex-col overflow-hidden border-slate-200">
      <CardHeader className="gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <CardTitle id="tickets-table-title">Maintenance Tickets</CardTitle>
          <Badge variant="default">{filteredTickets.length}</Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search unit or issue..."
              aria-label="Search maintenance tickets"
              className="h-8 w-44 rounded-md border border-slate-200 bg-white pr-2.5 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-0.5 rounded-md border border-slate-200 bg-[#F4F7FB] p-0.5">
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                className={cn(
                  'rounded px-2 py-1 text-xs font-medium transition-colors cursor-pointer',
                  filter === status
                    ? 'bg-white text-[#0B1E4D] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1E4D]'
                )}
              >
                {status}
              </button>
            ))}
          </div>

          {onAddTicket && (
            <Button
              size="sm"
              disabled={!isLiveDb || properties.length === 0}
              onClick={() => setShowForm((prev) => !prev)}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New Ticket
            </Button>
          )}
        </div>
      </CardHeader>

      {showForm && (
        <CardContent className="border-b border-slate-100 bg-[#F4F7FB]/70">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-2.5 sm:grid-cols-6">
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

            {tenants && tenants.length > 0 ? (
              <select
                value={form.tenant_id}
                onChange={(e) => setForm({ ...form, tenant_id: e.target.value })}
                className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-sky-600 focus:outline-none"
              >
                <option value="">Tenant (self / walk-in)</option>
                {tenants.map((t) => (
                  <option key={t.user_id} value={t.user_id}>
                    {t.full_name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                placeholder="Tenant name"
                value={form.tenant_name}
                onChange={(e) => setForm({ ...form, tenant_name: e.target.value })}
                className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-sky-600 focus:outline-none"
              />
            )}

            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-sky-600 focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={form.urgency_level}
              onChange={(e) => setForm({ ...form, urgency_level: e.target.value })}
              className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-sky-600 focus:outline-none"
            >
              {URGENCIES.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>

            <input
              type="text"
              required
              placeholder="Complaint text..."
              value={form.raw_text}
              onChange={(e) => setForm({ ...form, raw_text: e.target.value })}
              className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-sky-600 focus:outline-none"
            />

            <Button type="submit" size="md" disabled={submitting}>
              {submitting ? 'Saving' : 'Save Ticket'}
            </Button>
          </form>
          {errorText && <p className="mt-2 text-xs text-red-600">{errorText}</p>}
        </CardContent>
      )}

      <div
        tabIndex={0}
        role="region"
        aria-labelledby="tickets-table-title"
        className="table-scroll-region"
      >
        <table className="ops-table text-left text-xs">
          <caption className="sr-only">Live maintenance ticket feed</caption>
          <thead>
            <tr className="border-b border-slate-200 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              <th scope="col" className="px-4 py-2.5">ID</th>
              <th scope="col" className="px-4 py-2.5">Unit</th>
              <th scope="col" className="px-4 py-2.5">Category</th>
              <th scope="col" className="px-4 py-2.5">Urgency</th>
              <th scope="col" className="px-4 py-2.5">Complaint</th>
              <th scope="col" className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredTickets.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-500">
                  {!isLiveDb ? (
                    <span className="inline-flex items-center gap-1.5 text-slate-600">
                      <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Supabase database offline
                    </span>
                  ) : (
                    'No tickets in database'
                  )}
                </td>
              </tr>
            ) : (
              filteredTickets.map((ticket) => {
                const prop = propertyMap.get(ticket.property_id)
                const unitLabel = prop
                  ? `${prop.unit_number} · ${prop.title}`
                  : `Property #${ticket.property_id ?? 'N/A'}`

                return (
                  <tr key={ticket.ticket_id} className="hover:bg-[#F4F7FB]/60">
                    <td
                      data-label="ID"
                      className="px-4 py-3 font-mono font-medium text-[#0B1E4D] tabular-nums whitespace-nowrap"
                    >
                      #{ticket.ticket_id}
                    </td>
                    <td
                      data-label="Unit"
                      className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap"
                    >
                      {unitLabel}
                    </td>
                    <td data-label="Category" className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      {ticket.category}
                    </td>
                    <td data-label="Urgency" className="px-4 py-3 whitespace-nowrap">
                      <Badge variant={URGENCY_VARIANTS[ticket.urgency_level] || 'default'}>
                        {ticket.urgency_level}
                      </Badge>
                    </td>
                    <td data-label="Complaint" className="max-w-xs px-4 py-3 text-slate-600">
                      <span className="line-clamp-2" title={ticket.raw_text}>
                        {ticket.raw_text}
                      </span>
                    </td>
                    <td data-label="Status" className="px-4 py-3 whitespace-nowrap">
                      <select
                        aria-label={`Status for ticket ${ticket.ticket_id}`}
                        value={ticket.status}
                        onChange={(e) => onStatusChange(ticket.ticket_id, e.target.value)}
                        className={cn(
                          'rounded-md border px-2 py-1 text-xs font-medium cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-600',
                          STATUS_STYLES[ticket.status] || 'border-slate-200 bg-white text-slate-700'
                        )}
                      >
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Closed">Closed</option>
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
  )
}
