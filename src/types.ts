export type ExpenseCategory =
  | 'Food & Chai'
  | 'Delivery'
  | 'Commute'
  | 'Subscriptions'
  | 'Study'
  | 'Fun'
  | 'Savings'

export type TabId = 'home' | 'expenses' | 'leaks' | 'weekly' | 'coach'

export interface GoalPreset {
  id: string
  label: string
  estimatedCost: number
  defaultWeeklySave: number
  icon: 'smartphone' | 'plane' | 'graduation' | 'laptop' | 'music' | 'shield' | 'sparkles'
  tagline: string
}

export interface Transaction {
  id: string
  title: string
  amount: number
  category: ExpenseCategory
  type: 'spend' | 'save'
  date: string // ISO date string
  recurring?: boolean
  note?: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'coach'
  text: string
  tag?: string
  amount?: number
  kind?: 'spend' | 'save' | 'goal' | 'tip'
  timestamp: string
}

export interface WeeklyCheckIn {
  weekKey: string
  completedAt: string
  spentThisWeek: number
  savedThisWeek: number
  habitNum: number
  note?: string
}

export interface ReminderSettings {
  enabled: boolean
  day: 'Sun' | 'Mon' | 'Fri' | 'Sat'
  time: string // HH:mm
  lastTested?: string
  dismissedWeek?: string
  lastCheckInWeek?: string
  lastCheckInAt?: string
}

export interface UserProfile {
  id: string
  name: string
  goalLabel: string
  goalId: string
  goalIcon: GoalPreset['icon']
  goalTarget: number
  weeklyWasteEstimate: number
  weeklySaveTarget: number
  weeklySpendCap: number
  savedTotal: number
  streakDays: number
  transactions: Transaction[]
  messages: ChatMessage[]
  reminders: ReminderSettings
  createdAt: string
  lastSaveDate?: string
  weeklyCheckIns?: WeeklyCheckIn[]
}

export interface DetectedLeak {
  id: string
  title: string
  category: ExpenseCategory
  count: number
  unitAmount: number
  weeklyAvg: number
  yearlyCost: number
  pctOfGoal: number
  swapTip: string
  habitRef: string
}
