# HealthNet

HealthNet checks whether a US healthcare provider is who a listing says they are. It compares the listing with the national NPI registry and the federal exclusion list, and shows each place where they disagree.

**Live:** https://health-net-pink.vercel.app

## The problem

**Directories are wrong.** Patients call provider after provider from their health plan's list and find dead numbers, or people who left years ago. In 2025 the HHS Office of Inspector General reported that [many Medicare Advantage and Medicaid plans list inactive behavioral health providers](https://oig.hhs.gov/reports/all/2025/many-medicare-advantage-and-medicaid-managed-care-plans-have-limited-behavioral-health-provider-networks-and-inactive-providers).

**An active NPI does not mean a provider is in good standing.** I looked up a random 300 of the 9,116 providers on the federal exclusion list who have an NPI. **278 of them (93%, 95% CI 90–96%) were still active in the NPI registry.** A tool that only looks up the number would clear them. Run `npm run measure:excluded` to repeat this.

## What it does

| Page | For | What you get |
| --- | --- | --- |
| **Check** | Anyone with a name or NPI | A side-by-side comparison of the listing and the federal record |
| **Find** | Patients | Active providers near a ZIP code, screened against the exclusion list, newest records first |
| **Audit** | Clinics and plans | A whole CSV checked at once, with corrections to download. Run it again later to see what changed |
| **Call list** | Patients who can't get an appointment | A dated call log, turned into a letter asking the plan for help or disputing a bill |

The call log and letters stay in the browser. They are never sent to the server.

## How well it works

Version 1 gave 60 points to any NPI that existed and never compared the name, so "Mickey Mouse" with a real doctor's NPI came out as **75% verified**. This version was tested on 360 real registry records that were not used while writing the rules:

| 3,000 test listings | Version 1 | Now |
| --- | --- | --- |
| Bad listings accepted | 76.0% | **0.2%** |
| Correct listings accepted | 100% | **99.9%** |
| Correct listings rejected | 0% | **0%** |

The records are real, but the errors in them were generated, so real directories will behave differently. Run `npm run benchmark` for the breakdown by error type.

## How it works

```
listing ──► NPI check digit ──► NPI registry (live) ──┐
        ──► exclusion list (monthly copy) ────────────┼──► judge() ──► result, score and evidence
        ──► provider website (optional) ──────────────┘
```

- **Rules you can trace.** `judge()` in [`lib/verify.ts`](lib/verify.ts) is a pure function from evidence to result. There is no AI model.
- **An outage is not a failure.** If a source is down, the check says "could not check" and leaves the score alone.
- **Names are compared the way people write them:** nicknames, typos, "Last, First", former names, credentials and multi-word names such as "Al Banna" or "Maria Lizbeth". See [`lib/names.ts`](lib/names.ts).
- **Exclusion matches are careful.** Only an NPI match counts as excluded. About nine in ten entries have no NPI, so a name match is shown as possible, never as fact.
- **Website checks cannot reach private networks.** The address is checked at the moment of connection and after every redirect. See [`lib/net.ts`](lib/net.ts).

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4 and Vitest. No database, accounts or API keys.

## Run it

Needs Node.js 20.9 or later.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

If every check says the NPI registry did not respond, your network's DNS may not resolve `npiregistry.cms.hhs.gov`. Create a file named `.env.local` containing:

```
DNS_SERVERS=1.1.1.1
```

| Command | What it does |
| --- | --- |
| `npm test` | Runs the tests |
| `npm run typecheck` | Checks types |
| `npm run benchmark` | Compares version 1 with the current rules |
| `npm run data:leie` | Downloads the latest exclusion list |

A GitHub Action refreshes the exclusion list on the 11th of each month.

## Limits

- It cannot tell whether a provider takes your plan or new patients. Only a call can.
- It does not check state licences or quality of care.
- It covers the United States only.
- Rate limits are counted per server instance, so they slow abuse but do not stop it.
- It is not legal or medical advice.

## License

Private and proprietary. All rights reserved.
