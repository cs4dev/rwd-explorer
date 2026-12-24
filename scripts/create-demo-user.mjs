// Creates the public, read-only demo account through Supabase's admin API.
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
const response = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
  method: 'POST',
  headers: {
    authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    'content-type': 'application/json'
  },
  body: JSON.stringify({ email: 'demo@rwd-explorer.local', password: 'demo-password', email_confirm: true })
})
const body = await response.json()
if (response.ok) process.stdout.write('Created demo@rwd-explorer.local\n')
else if (body.error_code === 'email_exists') process.stdout.write('Already there\n')
else {
  process.stderr.write(`Could not create the demo account: ${response.status} ${JSON.stringify(body)}\n`)
  process.exit(1)
}
