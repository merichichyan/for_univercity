// Provider-agnostic interface. Add a provider by implementing `AiProvider`
// and registering it below; select it with the AI_PROVIDER secret.

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface CompletionInput {
  system: string
  messages: ChatMessage[]
  maxTokens?: number
}

export interface AiProvider {
  name: string
  complete(input: CompletionInput): Promise<string>
}

function required(name: string) {
  const v = Deno.env.get(name)
  if (!v) throw new Error(`Missing secret ${name}`)
  return v
}

const anthropic = (): AiProvider => ({
  name: 'anthropic',
  async complete({ system, messages, maxTokens = 1200 }) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': required('ANTHROPIC_API_KEY'),
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: Deno.env.get('AI_MODEL') ?? 'claude-sonnet-5-5',
        max_tokens: maxTokens,
        system,
        messages,
      }),
    })
    if (!res.ok) throw new Error(`Anthropic error ${res.status}: ${await res.text()}`)
    const data = await res.json()
    return (data.content ?? []).filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('')
  },
})

const openai = (): AiProvider => ({
  name: 'openai',
  async complete({ system, messages, maxTokens = 1200 }) {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${required('OPENAI_API_KEY')}` },
      body: JSON.stringify({
        model: required('AI_MODEL'), // set explicitly for OpenAI, e.g. a current GPT model id
        max_tokens: maxTokens,
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: system }, ...messages],
      }),
    })
    if (!res.ok) throw new Error(`OpenAI error ${res.status}: ${await res.text()}`)
    const data = await res.json()
    return data.choices?.[0]?.message?.content ?? ''
  },
})

const registry: Record<string, () => AiProvider> = { anthropic, openai }

export function getProvider(): AiProvider {
  const name = (Deno.env.get('AI_PROVIDER') ?? 'anthropic').toLowerCase()
  const make = registry[name]
  if (!make) throw new Error(`Unknown AI_PROVIDER "${name}". Use one of: ${Object.keys(registry).join(', ')}`)
  return make()
}
