export const SHIPPING_FLAT_CENTS = 600
export const FREE_SHIPPING_FROM_CENTS = 7500

export function shippingFor(subtotalCents: number) {
  return subtotalCents === 0 || subtotalCents >= FREE_SHIPPING_FROM_CENTS ? 0 : SHIPPING_FLAT_CENTS
}

export class BackendError extends Error {}

export function orderNumber() {
  const alphabet = 'ACDEFGHJKLMNPQRTUVWXY34679'
  const arr = new Uint8Array(6)
  crypto.getRandomValues(arr)
  return 'GD-' + Array.from(arr, (b) => alphabet[b % alphabet.length]).join('')
}
