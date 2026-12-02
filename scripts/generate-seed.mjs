// Generates supabase/seed.sql from src/data/products.ts
// Usage: node --experimental-strip-types scripts/generate-seed.mjs
import { writeFileSync } from 'node:fs'
const { SAMPLE_PRODUCTS } = await import('../src/data/products.ts')

const q = (s) => `'${String(s).replace(/'/g, "''")}'`
const arr = (xs) => `array[${xs.map(q).join(', ')}]::text[]`
const json = (o) => `${q(JSON.stringify(o))}::jsonb`

const rows = SAMPLE_PRODUCTS.map((p) => `  (${[
  q(p.slug), q(p.name), q(p.tagline), q(p.description), p.priceCents, q(p.category),
  arr(p.tags), arr(p.occasions), json(p.mainGift), json(p.papercraft), q(p.special),
  json(p.personalization), q(p.art), p.featured, p.active, p.stock,
].join(', ')})`)

const sql = `-- Sample catalogue (generated from src/data/products.ts). Prices are placeholders.
insert into public.products
  (slug, name, tagline, description, price_cents, category, tags, occasions, main_gift, papercraft, special, personalization, art, featured, active, stock)
values
${rows.join(',\n')}
on conflict (slug) do nothing;

-- Make yourself an admin after signing up:
-- update public.profiles set role = 'admin' where email = 'you@example.com';
`
writeFileSync(new URL('../supabase/seed.sql', import.meta.url), sql)
console.log('Wrote supabase/seed.sql with', rows.length, 'products')
