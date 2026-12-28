export const name = 'provider'
export function apply(ctx) {
  console.log('[provider] apply')
  ctx.provide('greeter', { hello: () => 'hello from provider' })
}