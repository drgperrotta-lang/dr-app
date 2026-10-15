export type Employee = {
  id: string
  first_name: string
  last_name: string
  email: string | null
  phone: string | null
  role: 'amministratore' | 'responsabile' | 'caposquadra' | 'operaio'
  active: boolean
}

export type Site = {
  id: string
  name: string
  client_name: string | null
  address: string | null
  service_type: string | null
  status: string
  notes: string | null
}

export type Vehicle = {
  id: string
  name: string
  plate: string | null
  vehicle_type: string | null
  status: string
  notes: string | null
}

export type WorkOrder = {
  id: string
  order_number: number
  work_date: string
  status: string
  priority: string
  notes: string | null
  planned_start_time: string | null
  planned_end_time: string | null
  sites?: { name: string } | null
  manager?: { first_name: string; last_name: string } | null
  foreman?: { first_name: string; last_name: string } | null
}

export type DailyReport = {
  id: string
  report_number: number
  report_date: string
  total_hours: number | null
  work_status: string
  approval_status: string
  completed_tasks: string | null
  final_notes: string | null
  sites?: { name: string } | null
  foreman?: { first_name: string; last_name: string } | null
}
