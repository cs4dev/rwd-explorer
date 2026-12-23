# Persona — Hiring reviewer

**Who:** Engineer on the hiring team looking at the candidate's public repo for about five minutes.

**Device + viewport:** Laptop, 1280px wide  ·  mockup `data-device`: desktop

## Context of use
- Arrives from the README after starting the stack: demo sign-in details are on the sign-in screen.
- Probably has no Claude API key set: everything except the AI helper must work without one.
- Looks for evidence of the architecture: two separately built apps, a real kernel, real access rules.

## Top tasks (in order of frequency)
1. Start it, sign in, and click through cohorts and a query.
2. Try the AI helper, or see clearly what it needs.
3. Stop one micro-frontend and see the other keep working.

## Words they use / avoid
- Plain engineering terms are fine when something is not running: name the service and the command that starts it.

## Must never happen
- A blank page or a spinner that never ends because one service is down.
- Being asked for an account, key or download the README did not mention.
