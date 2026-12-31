# HealthNet

Tap where it hurts on a 3D body, or write it in English, Hindi or Hinglish. HealthNet suggests which type of doctor to see, finds one near you, and opens directions. It works for India and the United States, with a switch at the top of every page.

**Live:** https://health-net-pink.vercel.app

## How it looks

**1. Tap where it hurts.** Turn the 3D figure and tap a part, or type. The parts you mention light up.

![The home page: a 3D clay figure with the knees selected, next to common knee and leg symptoms](docs/1-tap-the-body.webp)

**2. See which doctor to visit.** One type, or two when the symptoms fit both. Each doctor has a colour.

![Two result cards for knee pain: orthopaedic doctor first, or a physiotherapist](docs/2-which-doctor.webp)

**3. Go to one near you.** The pins match the doctor's colour, and Directions opens Google Maps.

![A list of orthopaedic clinics near Koramangala, Bengaluru, with a map and Directions buttons](docs/3-near-you.webp)

## The problem

**People don't know which doctor to see.** Is a numb hand a bone problem or a nerve problem? A wrong guess costs a day and a fee. HealthNet suggests one type of doctor, or two when the symptoms fit both, and says which to try first.

**It is hard to tell who is qualified.** A 2016 WHO report found that [57.3% of people practising modern medicine in India had no medical qualification](https://scroll.in/latest/811961/scroll_in). It used 2001 census data, and the health ministry later disputed it. HealthNet looks a doctor up in the Indian Medical Register.

**Directories go out of date.** In the US, HHS inspectors reported that [many health plans list inactive behavioral health providers](https://oig.hhs.gov/reports/all/2025/many-medicare-advantage-and-medicaid-managed-care-plans-have-limited-behavioral-health-provider-networks-and-inactive-providers). A listing can also look valid when it should not. Of 300 random providers on the federal exclusion list who have an NPI, **278 (93%, 95% CI 90–96%) were still active in the NPI registry**.

## What it does

| Page | India | United States |
| --- | --- | --- |
| **Which doctor?** | Turns symptoms into one or two of 21 doctor types. Emergencies show 112, 108, Tele-MANAS or the AIIMS poison centre | The same, with 911, 988 and Poison Help |
| **Near me** | Doctors, government hospitals, Jan Aushadhi stores, medical stores, blood banks and labs, by live location, area or PIN code | Doctors, urgent care, emergency rooms, pharmacies and labs, by live location, area or ZIP code |
| **Check a doctor** | Name and number against the Indian Medical Register, with each degree explained | Provider details against the NPI registry and the federal exclusion list, one at a time or as a CSV |
| **Help** | Helplines, Ayushman Bharat, Jan Aushadhi, eSanjeevani, OPD booking and blood stock | Helplines, low-cost clinics and insurance, plus a call log that becomes a letter to your plan |

Choosing a place opens Google Maps with directions from where you are. A button switches the India pages between English and Hindi.

## How well it works

**Choosing the doctor.** Tested on 212 descriptions from a public dataset that were kept aside while the rules were written:

| | Score |
| --- | --- |
| The first doctor type suggested is a sensible one | **82.1%** |
| At least one of the types suggested is sensible | **92%** |
| Always answering "general physician" | 58% |

The dataset is in English and covers 22 conditions. Hindi and Hinglish are covered by a smaller hand-written set in [`tests/data/cases.ts`](tests/data/cases.ts). Which doctor suits which condition was decided for this project, and no doctor has reviewed it. These scores are for the written rules alone, not for Gemini. Run `npm run accuracy` to repeat the test.

**Checking a US provider.** Version 1 gave 60 points to any NPI that existed and never compared the name, so "Mickey Mouse" with a real doctor's NPI came out as **75% verified**. This version was tested on 360 real registry records that were not used while writing the rules:

| 3,000 test listings | Version 1 | Now |
| --- | --- | --- |
| Bad listings accepted | 76.0% | **0.2%** |
| Correct listings accepted | 100% | **99.9%** |
| Correct listings rejected | 0% | **0%** |

The records are real, but the errors in them were generated, so real directories will behave differently. Run `npm run benchmark` for the breakdown by error type.

## How it works

1. **Written rules read the symptoms in the browser.** They pick one or two types of doctor and look for danger signs. On the live site, Google's Gemini then reads the text too and can improve the choice. If it takes longer than 6 seconds or fails, the rules' answer is shown.
2. **The location becomes a search.** Places come from OpenStreetMap: clinics that match the doctor type first, nearest first, then general hospitals that may have the department.
3. **The chosen place opens in Google Maps** with directions.

- **The 3D body does a job.** Tapping a part offers common symptoms for it, and typing lights up the parts you mention. Each part shares one colour with its doctor and the pins on the map. It is described once in [`components/body/parts.ts`](components/body/parts.ts), which draws both the 3D figure and a flat one for phones without 3D. A row of buttons does the same for keyboards and screen readers.
- **Danger signs cannot be overruled.** The rules are in [`lib/care/lexicon.ts`](lib/care/lexicon.ts). Gemini can raise the urgency but never lower it.
- **It understands "no".** "Seene mein dard nahi hai" does not count as chest pain. See [`lib/care/match.ts`](lib/care/match.ts).
- **It says where your words go.** On the live site they are sent to Gemini, and the page says so next to the button. Without a Gemini key, symptoms never leave the browser. When the rules spot an emergency, they answer at once and nothing is sent. The map service gets a location rounded to about 1 km.
- **An outage is never shown as an answer.** If the register or the map is down, the page says so instead of "not found". If the map service refuses the server, the browser asks it directly.
- **The register is handled with care.** Birth dates, parents' names and home addresses are dropped on arrival. The register has gaps, so "not found" is never treated as proof of anything.
- **US provider checks are fixed rules** over public records, in [`lib/verify.ts`](lib/verify.ts). Only an NPI match counts as excluded; a name match is shown as possible.

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, Three.js, Leaflet and Vitest. No database and no accounts.

## Run it

Needs Node.js 20.9 or later.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. No keys are needed. These settings are optional, in `.env.local`:

| Setting | What it does |
| --- | --- |
| `GEMINI_API_KEY` | Lets Google's Gemini read the symptoms as well as the rules. Open `/api/status` to see if the key works |
| `GEMINI_MODEL` | Which Gemini model to use. The default is `gemini-3.5-flash-lite`, the fastest. Answers that take over 6 seconds are dropped and the rules are used |
| `APP_USER_AGENT` | How the app names itself to the map services. Set your own if you run a copy |
| `DNS_SERVERS` | For example `1.1.1.1`, if your network cannot find `npiregistry.cms.hhs.gov` |

| Command | What it does |
| --- | --- |
| `npm test` | Runs the tests |
| `npm run typecheck` | Checks types |
| `npm run accuracy` | Scores the doctor suggestions |
| `npm run benchmark` | Compares version 1 of the US check with the current rules |
| `npm run measure:excluded` | Counts excluded providers who are still active in the registry |
| `npm run data:leie` | Downloads the latest US exclusion list |

A GitHub Action refreshes the exclusion list on the 11th of each month.

## Limits

- It suggests who to see. It does not diagnose, and it is not medical or legal advice.
- OpenStreetMap has no star ratings and few clinics in small towns, so every list links to Google Maps as well.
- The Indian Medical Register covers modern medicine only, not dentists, AYUSH doctors or physiotherapists.
- It cannot tell whether a US provider takes your plan or new patients. Only a call can.
- With Gemini on, [Google's terms](https://aistudio.google.com/docs/terms) apply. They rule out medical advice and sites aimed at under-18s, and let Google use text sent through a free key. Use a key from a project with billing on for real visitors.
- Rate limits are counted per server instance, so they slow abuse but do not stop it.

## Data

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Symptom test data from [gretelai/symptom_to_diagnosis](https://huggingface.co/datasets/gretelai/symptom_to_diagnosis), Apache 2.0.

## License

Private and proprietary. All rights reserved.
