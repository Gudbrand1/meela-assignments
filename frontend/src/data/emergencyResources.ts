// Emergency resources shown when a user says they are in crisis. Personal touch that I thought appropriate

export interface EmergencyLine {
  name: string
  number: string
}

export interface EmergencyResource {
  code: string
  label: string
  lines: EmergencyLine[]
}

export const DEFAULT_COUNTRY = 'EU'

export const EMERGENCY_RESOURCES: EmergencyResource[] = [
  {
    code: 'EU',
    label: 'European Union',
    lines: [
      { name: 'Emergency services', number: '112' },
      { name: 'EU-wide support line for emotional distress', number: '116 123' },
    ],
  },
  {
    code: 'SE',
    label: 'Sweden',
    lines: [
      { name: 'Emergency services', number: '112' },
      { name: 'Mind Självmordslinjen (suicide prevention)', number: '90101' },
    ],
  },
  {
    code: 'GB',
    label: 'United Kingdom',
    lines: [
      { name: 'Emergency services', number: '999' },
      { name: 'NHS urgent help', number: '111 (option 2)' },
      { name: 'Samaritans', number: '116 123' },
    ],
  },
]
