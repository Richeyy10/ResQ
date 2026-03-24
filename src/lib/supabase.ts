import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type IncidentType = 'medical' | 'police' | 'fire' | 'disaster'
export type IncidentStatus = 'pending' | 'assigned' | 'en_route' | 'on_scene' | 'resolved'
export type Severity = 'critical' | 'urgent' | 'moderate'

export interface Incident {
  id: string
  tracking_code: string
  type: IncidentType
  description: string
  latitude: number
  longitude: number
  address: string
  status: IncidentStatus
  severity: Severity
  reporter_phone: string
  responder_id: string | null
  media_url: string | null
  ai_summary: string | null
  created_at: string
  updated_at: string
}

export interface Responder {
  id: string
  name: string
  agency_id: string
  status: 'available' | 'busy' | 'offline'
  latitude: number
  longitude: number
}

export interface Agency {
  id: string
  name: string
  type: IncidentType
  state: string
  lga: string
}