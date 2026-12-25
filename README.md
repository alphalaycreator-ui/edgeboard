# EdgeBoard

**Is this contest worth entering? Do the denominator math first.**

EdgeBoard is an expected-value calculator for hackathons, bounties and creator
contests. Organizers advertise the prize pool; your odds live in the other
number — how many valid submissions you are up against. EdgeBoard turns both
into three numbers and a verdict, before you spend a weekend building:

- **Base win rate** = cash winner slots ÷ valid submissions
- **Expected prize** = cash actually paid ÷ valid submissions
- **Expected hourly return** = expected prize ÷ your hours to enter

Registrations are not submissions, so EdgeBoard also models the
registration→submission conversion rate as an explicit scenario slider instead
of letting you guess silently.

## Features

1. **EV calculator** — prize pool, cash slots, submissions (or registrations ×
   conversion %), hours, and eligibility in; win rate, expected prize, expected
   hourly return and a red/yellow/green verdict out, with the reasoning shown.
2. **Real case library** — five opportunities screened in December 2026 with
   this exact math, each labeled with its source and check date: a DEV challenge
   with 530 submissions for 3 prizes (0.57% win rate, $5.66 EV), a region-locked
   bounty whose fine print said "Ukraine only", an acceptance-style bounty with
   675 PRs chasing 15 slots, a Devpost hackathon with 7,901 registrants, and
   this AWS Amplify hackathon itself. One click loads any case back into the
   calculator.
3. **Eligibility checklist** — six checks (region, real cash vs credits,
   countable denominator, AI policy, payout rail, reusable work product) that
   can each zero out the expected value.
4. **Comparison board** — save opportunities and rank them by expected hourly
   return. Stored in your browser's localStorage; nothing leaves the device.

## Run locally

Requires Node.js 24+.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm start
```

## Architecture

- Next.js (App Router) + React + TypeScript, single-page app.
- All computation is client-side and deterministic (`evaluate()` in
  `app/page.tsx`); no database, no auth, no external APIs, no paid services.
- Persistence is `localStorage` only.
- This shape is deliberate: the app is a screening tool, so it must be instant,
  free to run, and impossible to break with a backend outage during judging.

## Deploy on AWS Amplify

Built for the **AWS Amplify Your Ideas Competition** (#commercial-potential)
with the Amplify skill from the AWS Agent Toolkit:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify   # install the skill, restart agent
aws amplifygen3 create --name edgeboard                # create app + amplify.jsonc
aws amplifygen3 deploy                                 # preview environment URL
aws amplifygen3 deploy --env production                # production (after confirmation)
```

## Cost to run

**$0/month** on the Amplify Basic (free) plan: 5 vCPU-hours compute, 100 GB
data transfer, 1M CDN requests included. EdgeBoard calls no separately-billed
AWS services (no Bedrock, no S3), stores nothing server-side, and if the free
allowance is ever exhausted Amplify pauses delivery instead of billing.

## License

MIT — see [LICENSE](LICENSE).
