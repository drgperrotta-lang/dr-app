'use client'

import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import type { DailyReport, Employee, Site, Vehicle, WorkOrder } from '@/lib/types'
import { AlertTriangle, BriefcaseBusiness, Camera, CheckCircle2, ClipboardList, FileText, MapPin, Plus, RefreshCw, Truck, Users, Wrench } from 'lucide-react'

type Tab = 'dashboard' | 'ordini' | 'cantieri' | 'dipendenti' | 'mezzi' | 'rapportini' | 'mobile'

type LoadState = 'idle' | 'loading' | 'error' | 'ready'

function classNames(...items: Array<string | false | null | undefined>) {
  return items.filter(Boolean).join(' ')
}

function Badge({ children, tone = 'slate' }: { children: React.ReactNode; tone?: 'slate' | 'green' | 'red' | 'amber' | 'blue' }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
    green: 'bg-green-100 text-green-800 border-green-200',
    red: 'bg-red-100 text-red-800 border-red-200',
    amber: 'bg-amber-100 text-amber-800 border-amber-200',
    blue: 'bg-blue-100 text-blue-800 border-blue-200',
  }
  return <span className={classNames('inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium', tones[tone])}>{children}</span>
}

function toneForStatus(status?: string) {
  if (!status) return 'slate' as const
  if (['attivo', 'disponibile', 'completato', 'approvato'].includes(status)) return 'green' as const
  if (['urgente', 'non_disponibile', 'in_manutenzione', 'respinto', 'non_completato'].includes(status)) return 'red' as const
  if (['inviato', 'visto', 'in_corso', 'da_approvare', 'parzialmente_completato'].includes(status)) return 'blue' as const
  return 'amber' as const
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={classNames('rounded-3xl border border-slate-200 bg-white p-5 shadow-sm', className)}>{children}</div>
}

function StatCard({ icon: Icon, label, value, note }: { icon: any; label: string; value: string | number; note: string }) {
  return (
    <Card>
      <div className="flex items-center gap-4">
        <div className="rounded-2xl bg-slate-100 p-3"><Icon className="h-6 w-6" /></div>
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-xs text-slate-500">{note}</p>
        </div>
      </div>
    </Card>
  )
}

function formatName(e?: { first_name: string; last_name: string } | null) {
  if (!e) return 'Non assegnato'
  return `${e.first_name} ${e.last_name}`
}

export default function Home() {
  const [tab, setTab] = useState<Tab>('dashboard')
  const [loadState, setLoadState] = useState<LoadState>('idle')
  const [error, setError] = useState<string | null>(null)
  const [employees, setEmployees] = useState<Employee[]>([])
  const [sites, setSites] = useState<Site[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([])
  const [reports, setReports] = useState<DailyReport[]>([])

  const [newOrder, setNewOrder] = useState({
    work_date: new Date().toISOString().slice(0, 10),
    site_id: '',
    manager_id: '',
    foreman_id: '',
    planned_start_time: '07:00',
    planned_end_time: '15:00',
    notes: 'Servizi cimiteriali, pulizia viali e supporto operativo.',
  })

  async function loadData() {
    setLoadState('loading')
    setError(null)

    const [employeesRes, sitesRes, vehiclesRes, ordersRes, reportsRes] = await Promise.all([
      supabase.from('employees').select('*').order('last_name'),
      supabase.from('sites').select('*').order('name'),
      supabase.from('vehicles').select('*').order('name'),
      supabase
        .from('work_orders')
        .select('*, sites(name), manager:employees!work_orders_manager_id_fkey(first_name,last_name), foreman:employees!work_orders_foreman_id_fkey(first_name,last_name)')
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('daily_reports')
        .select('*, sites(name), foreman:employees!daily_reports_foreman_id_fkey(first_name,last_name)')
        .order('created_at', { ascending: false })
        .limit(20),
    ])

    const firstError = employeesRes.error || sitesRes.error || vehiclesRes.error || ordersRes.error || reportsRes.error
    if (firstError) {
      setError(firstError.message)
      setLoadState('error')
      return
    }

    setEmployees((employeesRes.data || []) as Employee[])
    setSites((sitesRes.data || []) as Site[])
    setVehicles((vehiclesRes.data || []) as Vehicle[])
    setWorkOrders((ordersRes.data || []) as WorkOrder[])
    setReports((reportsRes.data || []) as DailyReport[])
    setLoadState('ready')
  }

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (sites[0] && !newOrder.site_id) setNewOrder((x) => ({ ...x, site_id: sites[0].id }))
    const responsabile = employees.find((e) => e.role === 'responsabile')
    const caposquadra = employees.find((e) => e.role === 'caposquadra')
    setNewOrder((x) => ({
      ...x,
      manager_id: x.manager_id || responsabile?.id || '',
      foreman_id: x.foreman_id || caposquadra?.id || '',
    }))
  }, [sites, employees])

  const dashboard = useMemo(() => ({
    activeSites: sites.filter((s) => s.status === 'attivo').length,
    employees: employees.filter((e) => e.active).length,
    orders: workOrders.length,
    reportsToApprove: reports.filter((r) => r.approval_status === 'da_approvare' || r.approval_status === 'inviato').length,
  }), [sites, employees, workOrders, reports])

  async function createWorkOrder() {
    if (!newOrder.site_id || !newOrder.manager_id) {
      alert('Seleziona almeno cantiere e responsabile.')
      return
    }

    const { error } = await supabase.from('work_orders').insert({
      work_date: newOrder.work_date,
      site_id: newOrder.site_id,
      manager_id: newOrder.manager_id,
      foreman_id: newOrder.foreman_id || null,
      planned_start_time: newOrder.planned_start_time,
      planned_end_time: newOrder.planned_end_time,
      priority: 'normale',
      notes: newOrder.notes,
      status: 'inviato',
      sent_at: new Date().toISOString(),
      created_by: newOrder.manager_id,
    })

    if (error) {
      alert(`Errore creazione ordine: ${error.message}`)
      return
    }
    await loadData()
    setTab('ordini')
  }

  async function createReportFromFirstOrder() {
    const order = workOrders[0]
    const foreman = employees.find((e) => e.role === 'caposquadra')
    if (!order || !foreman) {
      alert('Serve almeno un ordine di lavoro e un caposquadra.')
      return
    }
    const { error } = await supabase.from('daily_reports').insert({
      work_order_id: order.id,
      site_id: (order as any).site_id,
      foreman_id: foreman.id,
      report_date: order.work_date,
      actual_start_time: '07:00',
      actual_end_time: '15:00',
      break_minutes: 60,
      total_hours: 7,
      completed_tasks: 'Attività svolte come da ordine di lavoro.',
      final_notes: 'Rapportino creato da DR app v1.',
      work_status: 'completato',
      approval_status: 'da_approvare',
    })
    if (error) {
      alert(`Errore creazione rapportino: ${error.message}`)
      return
    }
    await loadData()
    setTab('rapportini')
  }

  function downloadReportPdf(report: DailyReport) {
    import('jspdf').then(({ default: jsPDF }) => {
      const doc = new jsPDF()
      doc.setFontSize(18)
      doc.text('DR app - Rapportino di lavoro', 14, 20)
      doc.setFontSize(11)
      doc.text('D.R. Multiservice srl', 14, 30)
      doc.text(`Rapportino n. ${report.report_number}`, 14, 45)
      doc.text(`Data: ${report.report_date}`, 14, 53)
      doc.text(`Cantiere: ${report.sites?.name || 'N/D'}`, 14, 61)
      doc.text(`Caposquadra: ${formatName(report.foreman)}`, 14, 69)
      doc.text(`Ore totali: ${report.total_hours || 0}`, 14, 77)
      doc.text(`Stato lavoro: ${report.work_status}`, 14, 85)
      doc.text(`Stato approvazione: ${report.approval_status}`, 14, 93)
      doc.text('Attività svolte:', 14, 108)
      doc.text(doc.splitTextToSize(report.completed_tasks || 'Nessuna descrizione inserita.', 180), 14, 116)
      doc.text('Note finali:', 14, 145)
      doc.text(doc.splitTextToSize(report.final_notes || 'Nessuna nota inserita.', 180), 14, 153)
      doc.save(`rapportino-${report.report_number || 'dr-app'}.pdf`)
    })
  }

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'ordini', label: 'Ordini' },
    { key: 'cantieri', label: 'Cantieri' },
    { key: 'dipendenti', label: 'Dipendenti' },
    { key: 'mezzi', label: 'Mezzi' },
    { key: 'rapportini', label: 'Rapportini' },
    { key: 'mobile', label: 'Mobile' },
  ]

  return (
    <main className="min-h-screen p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">DR app</h1>
            <p className="text-slate-600">D.R. Multiservice srl · Cantieri, ordini, rapportini, foto e mezzi</p>
          </div>
          <button onClick={loadData} className="inline-flex items-center justify-center rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-slate-800">
            <RefreshCw className="mr-2 h-4 w-4" /> Aggiorna dati
          </button>
        </header>

        {loadState === 'loading' && <Card>Caricamento dati da Supabase...</Card>}
        {error && <Card className="border-red-200 bg-red-50 text-red-800"><strong>Errore Supabase:</strong> {error}</Card>}

        <nav className="grid grid-cols-2 gap-2 rounded-3xl bg-white p-2 shadow-sm md:grid-cols-7">
          {tabs.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)} className={classNames('rounded-2xl px-3 py-2 text-sm font-semibold', tab === t.key ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100')}>
              {t.label}
            </button>
          ))}
        </nav>

        {tab === 'dashboard' && (
          <section className="space-y-4">
            <div className="grid gap-4 md:grid-cols-4">
              <StatCard icon={MapPin} label="Cantieri attivi" value={dashboard.activeSites} note="Dal database sites" />
              <StatCard icon={Users} label="Dipendenti" value={dashboard.employees} note="Dal database employees" />
              <StatCard icon={ClipboardList} label="Ordini" value={dashboard.orders} note="Ultimi 20 ordini" />
              <StatCard icon={FileText} label="Rapportini da gestire" value={dashboard.reportsToApprove} note="Da approvare/inviati" />
            </div>

            <Card>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold">Crea ordine rapido</h2>
                <BriefcaseBusiness className="h-5 w-5 text-slate-500" />
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <label className="space-y-1 text-sm font-medium">Data
                  <input className="w-full rounded-2xl border p-3" type="date" value={newOrder.work_date} onChange={(e) => setNewOrder({ ...newOrder, work_date: e.target.value })} />
                </label>
                <label className="space-y-1 text-sm font-medium">Cantiere
                  <select className="w-full rounded-2xl border p-3" value={newOrder.site_id} onChange={(e) => setNewOrder({ ...newOrder, site_id: e.target.value })}>
                    {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </label>
                <label className="space-y-1 text-sm font-medium">Responsabile
                  <select className="w-full rounded-2xl border p-3" value={newOrder.manager_id} onChange={(e) => setNewOrder({ ...newOrder, manager_id: e.target.value })}>
                    <option value="">Seleziona</option>
                    {employees.map((e) => <option key={e.id} value={e.id}>{e.first_name} {e.last_name} · {e.role}</option>)}
                  </select>
                </label>
                <label className="space-y-1 text-sm font-medium">Caposquadra
                  <select className="w-full rounded-2xl border p-3" value={newOrder.foreman_id} onChange={(e) => setNewOrder({ ...newOrder, foreman_id: e.target.value })}>
                    <option value="">Seleziona</option>
                    {employees.map((e) => <option key={e.id} value={e.id}>{e.first_name} {e.last_name} · {e.role}</option>)}
                  </select>
                </label>
                <label className="space-y-1 text-sm font-medium">Ora inizio
                  <input className="w-full rounded-2xl border p-3" type="time" value={newOrder.planned_start_time} onChange={(e) => setNewOrder({ ...newOrder, planned_start_time: e.target.value })} />
                </label>
                <label className="space-y-1 text-sm font-medium">Ora fine
                  <input className="w-full rounded-2xl border p-3" type="time" value={newOrder.planned_end_time} onChange={(e) => setNewOrder({ ...newOrder, planned_end_time: e.target.value })} />
                </label>
                <label className="space-y-1 text-sm font-medium md:col-span-3">Note / attività
                  <textarea className="min-h-24 w-full rounded-2xl border p-3" value={newOrder.notes} onChange={(e) => setNewOrder({ ...newOrder, notes: e.target.value })} />
                </label>
              </div>
              <button onClick={createWorkOrder} className="mt-4 inline-flex items-center rounded-2xl bg-blue-700 px-4 py-3 text-sm font-bold text-white hover:bg-blue-800"><Plus className="mr-2 h-4 w-4" /> Crea ordine di lavoro</button>
            </Card>
          </section>
        )}

        {tab === 'ordini' && (
          <Card>
            <h2 className="mb-4 text-xl font-bold">Ordini di lavoro</h2>
            <div className="space-y-3">
              {workOrders.length === 0 && <p className="text-slate-500">Nessun ordine presente. Creane uno dalla Dashboard.</p>}
              {workOrders.map((o) => (
                <div key={o.id} className="rounded-2xl border p-4">
                  <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="font-bold">Ordine #{o.order_number} · {o.sites?.name || 'Cantiere non disponibile'}</p>
                      <p className="text-sm text-slate-500">{o.work_date} · {o.planned_start_time || '--'} - {o.planned_end_time || '--'}</p>
                      <p className="mt-2 text-sm">Responsabile: {formatName(o.manager)} · Caposquadra: {formatName(o.foreman)}</p>
                      <p className="mt-2 text-sm text-slate-700">{o.notes}</p>
                    </div>
                    <Badge tone={toneForStatus(o.status)}>{o.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {tab === 'cantieri' && (
          <Card>
            <h2 className="mb-4 text-xl font-bold">Cantieri</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {sites.map((s) => (
                <div key={s.id} className="rounded-2xl border p-4">
                  <div className="flex items-center justify-between gap-2"><p className="font-bold">{s.name}</p><Badge tone={toneForStatus(s.status)}>{s.status}</Badge></div>
                  <p className="text-sm text-slate-500">{s.client_name || 'Cliente non inserito'}</p>
                  <p className="mt-2 text-sm">{s.service_type}</p>
                  <p className="mt-2 text-sm text-slate-500">{s.notes}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {tab === 'dipendenti' && (
          <Card>
            <h2 className="mb-4 text-xl font-bold">Dipendenti</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {employees.map((e) => (
                <div key={e.id} className="rounded-2xl border p-4">
                  <div className="flex items-center justify-between gap-2"><p className="font-bold">{e.first_name} {e.last_name}</p><Badge tone="blue">{e.role}</Badge></div>
                  <p className="text-sm text-slate-500">{e.email || 'Email non inserita'}</p>
                  <p className="text-sm text-slate-500">{e.active ? 'Attivo' : 'Non attivo'}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {tab === 'mezzi' && (
          <Card>
            <h2 className="mb-4 text-xl font-bold">Mezzi</h2>
            <div className="space-y-3">
              {vehicles.map((v) => (
                <div key={v.id} className="flex flex-col gap-3 rounded-2xl border p-4 md:flex-row md:items-center md:justify-between">
                  <div className="flex items-center gap-3"><Truck className="h-5 w-5" /><div><p className="font-bold">{v.name}</p><p className="text-sm text-slate-500">{v.vehicle_type || 'Tipologia non inserita'} · Targa: {v.plate || 'da inserire'}</p></div></div>
                  <div className="flex items-center gap-2"><Badge tone={toneForStatus(v.status)}>{v.status}</Badge><button className="rounded-2xl border px-3 py-2 text-sm font-semibold"><Wrench className="mr-1 inline h-4 w-4" /> Segnala</button></div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {tab === 'rapportini' && (
          <Card>
            <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <h2 className="text-xl font-bold">Rapportini</h2>
              <button onClick={createReportFromFirstOrder} className="rounded-2xl bg-blue-700 px-4 py-3 text-sm font-bold text-white hover:bg-blue-800">Crea rapportino demo dal primo ordine</button>
            </div>
            <div className="space-y-3">
              {reports.length === 0 && <p className="text-slate-500">Nessun rapportino presente.</p>}
              {reports.map((r) => (
                <div key={r.id} className="rounded-2xl border p-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="font-bold">Rapportino #{r.report_number} · {r.sites?.name || 'Cantiere non disponibile'}</p>
                      <p className="text-sm text-slate-500">{r.report_date} · Caposquadra: {formatName(r.foreman)} · Ore: {r.total_hours || 0}</p>
                      <p className="mt-2 text-sm">{r.completed_tasks}</p>
                    </div>
                    <div className="flex flex-wrap gap-2"><Badge tone={toneForStatus(r.work_status)}>{r.work_status}</Badge><Badge tone={toneForStatus(r.approval_status)}>{r.approval_status}</Badge><button onClick={() => downloadReportPdf(r)} className="rounded-2xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white">PDF</button></div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {tab === 'mobile' && (
          <section className="mx-auto max-w-sm">
            <Card className="rounded-[2rem] border-2 shadow-lg">
              <div className="text-center">
                <p className="text-sm text-slate-500">Vista operaio/caposquadra</p>
                <h2 className="text-2xl font-bold">Il mio lavoro di oggi</h2>
              </div>
              <div className="mt-4 rounded-3xl border bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Ordine più recente</p>
                <p className="mt-1 font-bold">{workOrders[0]?.sites?.name || sites[0]?.name || 'Nessun ordine'}</p>
                <p className="text-sm text-slate-500">{workOrders[0]?.work_date || new Date().toISOString().slice(0, 10)}</p>
                <p className="mt-2 text-sm">{workOrders[0]?.notes || 'Nessuna attività inserita.'}</p>
              </div>
              <div className="mt-4 space-y-2">
                <button className="w-full rounded-2xl bg-green-700 px-4 py-3 font-bold text-white"><CheckCircle2 className="mr-2 inline h-4 w-4" /> Conferma presa visione</button>
                <button className="w-full rounded-2xl border px-4 py-3 font-bold"><Camera className="mr-2 inline h-4 w-4" /> Carica foto</button>
                <button className="w-full rounded-2xl border px-4 py-3 font-bold"><AlertTriangle className="mr-2 inline h-4 w-4" /> Segnala problema</button>
                <button onClick={createReportFromFirstOrder} className="w-full rounded-2xl bg-slate-900 px-4 py-3 font-bold text-white"><FileText className="mr-2 inline h-4 w-4" /> Compila rapportino</button>
              </div>
            </Card>
          </section>
        )}
      </div>
    </main>
  )
}
