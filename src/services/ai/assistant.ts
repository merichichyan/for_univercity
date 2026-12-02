/**
 * Gift assistant client. The UI calls `askGiftDetective` and never knows which engine answered,
 * except through `reply.source`, which the UI always displays.
 *
 *  - live: POST to the Supabase Edge Function `gift-assistant` (supabase/functions/gift-assistant).
 *          The API key lives only in the function's secrets. Provider is chosen server-side.
 *  - demo: local rule-based matcher (demoEngine.ts), clearly labelled.
 *
 * If live mode fails we surface an error — we never silently substitute demo answers.
 */
import { isLiveAi } from '../../config/env'
import { getSupabase } from '../../lib/supabase'
import type { Product } from '../../types'
import { demoReply } from './demoEngine'
import type { AssistantReply, ChatTurn, GiftBrief } from './types'

export const assistantMode: 'live' | 'demo' = isLiveAi ? 'live' : 'demo'

export class AssistantError extends Error {}

export async function askGiftDetective(turns: ChatTurn[], products: Product[], brief?: GiftBrief): Promise<AssistantReply> {
  if (assistantMode === 'live') {
    const supabase = await getSupabase()
    const { data, error } = await supabase.functions.invoke('gift-assistant', {
      body: { messages: turns.map(({ role, content }) => ({ role, content })), brief },
    })
    if (error || !data) throw new AssistantError('The Gift Detective could not answer just now. Your message is still here — try sending it again.')
    const reply = data as AssistantReply
    // Only keep products that really exist in the catalogue.
    reply.recommendations = (reply.recommendations ?? []).filter((r) => products.some((p) => p.id === r.productId || p.slug === r.productId))
    reply.recommendations = reply.recommendations.map((r) => ({ ...r, productId: products.find((p) => p.slug === r.productId)?.id ?? r.productId }))
    reply.source = 'ai'
    return reply
  }
  // Demo: small delay so the loading state is visible and honest about "thinking" being local.
  await new Promise((r) => setTimeout(r, 650))
  return demoReply(turns, products, brief)
}
