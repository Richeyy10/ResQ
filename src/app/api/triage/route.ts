import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { supabase } from '@/lib/supabase'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
})

export async function POST(req: NextRequest) {
  const { incidentId } = await req.json()

  // Fetch incident
  const { data: incident, error } = await supabase
    .from('incidents')
    .select('*')
    .eq('id', incidentId)
    .single()

  if (error || !incident) {
    return NextResponse.json({ error: 'Incident not found' }, { status: 404 })
  }

  const prompt = `
You are an emergency response AI triage system for ResQ, Nigeria's national emergency response network.

Analyze this incident and respond with a JSON object only — no extra text.

Incident Details:
- Type: ${incident.type}
- Description: ${incident.description || 'No description provided'}
- Location: ${incident.address}
- Reported at: ${incident.created_at}

Respond with this exact JSON structure:
{
  "severity": "critical" | "urgent" | "moderate",
  "summary": "2-3 sentence assessment of the situation and recommended immediate actions for responders",
  "recommended_agency": "specific agency type that should respond",
  "estimated_response_priority": 1-10
}

Severity guide:
- critical: life-threatening, immediate danger, multiple casualties possible
- urgent: serious situation requiring fast response but not immediately life-threatening
- moderate: situation is concerning but not immediately dangerous
`

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 500,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = response.content[0].type === 'text' ? response.content[0].text : ''
    const clean = text.replace(/```json|```/g, '').trim()
    const result = JSON.parse(clean)

    // Update incident with AI assessment
    await supabase.from('incidents').update({
      severity: result.severity,
      ai_summary: result.summary,
      updated_at: new Date().toISOString(),
    }).eq('id', incidentId)

    return NextResponse.json(result)
  } catch (err) {
    return NextResponse.json({ error: 'Triage failed' }, { status: 500 })
  }
}