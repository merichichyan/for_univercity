export interface GiftBrief {
  recipient?: string // relationship, e.g. "best friend"
  name?: string
  age?: number
  occasion?: string // Occasion id
  interests: string[] // normalised interest tags
  budgetCents?: number | null
  tone?: string[] // e.g. playful, sentimental
}

export interface Recommendation {
  productId: string
  reason: string
  personalization: string[]
}

export interface AssistantReply {
  reply: string
  recommendations: Recommendation[]
  quickReplies: string[]
  brief: GiftBrief
  /** "ai" = a real model answered via the server function; "demo" = rule-based matching. */
  source: 'ai' | 'demo'
}

export interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
  /** Product ids already shown, so refinements can show new options. */
  shownProductIds?: string[]
}
