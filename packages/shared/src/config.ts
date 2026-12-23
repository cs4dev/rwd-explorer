/** Values come from the root .env at build time. Vite only passes on the public ones: see vite.shared.ts. */
export function readConfig(name: `PUBLIC_${string}` | 'SUPABASE_URL' | 'SUPABASE_PUBLISHABLE_KEY'): string {
  const value: unknown = import.meta.env[name]
  if (typeof value !== 'string' || !value) throw new Error(`${name} is not set. Run: npm run setup`)
  return value
}
