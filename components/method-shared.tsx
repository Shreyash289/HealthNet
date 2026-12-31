import { aiEnabled } from '@/lib/care/ai';
import { ACCURACY } from '@/lib/care/results';
import { COUNTRIES, type Country } from '@/lib/country';
import { showRadius } from '@/lib/places/maps';

/** The parts of the method that are the same in both countries. */
export function SuggestionMethod({ country }: { country: Country }) {
  const rows: [string, string][] = [
    ['The first doctor type suggested is a sensible one', `${ACCURACY.first}%`],
    ['At least one of the types suggested is sensible', `${ACCURACY.either}%`],
    ['Always answering “general physician” would score', `${ACCURACY.alwaysGp}%`],
  ];
  return (
    <>
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Choosing the doctor</h2>
        <p>About 80 symptoms, each written in English, Hindi and Hinglish, point to one or more of 21 types of doctor. “Seene mein dard nahi hai” is understood as no chest pain. When two types fit about equally well, you see both.</p>
        <p>Separate rules look for danger signs such as chest pain with sweating, sudden weakness on one side, a snake bite or thoughts of suicide. Those show {COUNTRIES[country].emergency} before anything else.</p>
        <p>{aiEnabled()
          ? 'Gemini, an AI model by Google, then reads the text too. It can choose a better doctor type or raise the urgency. It cannot remove a warning the rules raised. If it does not answer, you get the rules.'
          : 'This runs on your own device. The site can also use Gemini, an AI model by Google, but that is switched off right now.'}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">How often it is right</h2>
        <p>Measured on {ACCURACY.n} descriptions from a <a href="https://huggingface.co/datasets/gretelai/symptom_to_diagnosis">public symptom dataset</a> that were kept aside while the rules were written.{aiEnabled() && ' These scores are for the rules alone. The answers with Gemini have not been measured.'}</p>
        <table className="panel w-full text-left">
          <tbody className="divide-y divide-line">
            {rows.map(([label, value]) => <tr key={label}><th scope="row" className="p-4 font-normal">{label}</th><td className="p-4 text-right text-xl font-bold tabular-nums">{value}</td></tr>)}
          </tbody>
        </table>
        <p>Two limits matter. The dataset is in English and covers 22 conditions, so Hindi and Hinglish are checked with a smaller set of phrases written by hand. And the list of which doctor suits which condition was written for this project. No doctor has reviewed it.</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Finding places</h2>
        <p>Places come from <a href="https://www.openstreetmap.org/about">OpenStreetMap</a>. Clinics listed or named for your doctor type come first, nearest first. General hospitals follow, because they may have the department. If there are fewer than five matches, the search widens from {showRadius(5, country)} to {showRadius(15, country)} and then {showRadius(40, country)}.</p>
        <p>There are no star ratings in this data, so the order says nothing about quality. Big cities are covered well and small towns are not, which is why every list also links to Google Maps. Directions open in Google Maps.</p>
      </section>

    </>
  );
}

export function Privacy() {
  return (
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Your privacy</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>{aiEnabled() ? 'Your symptoms are sent to Google’s Gemini to choose the doctor type. HealthNet does not save them and asks Google not to store the request. Google’s terms still let it keep, read and learn from text sent through a free account, so leave out names and phone numbers.' : 'Your symptoms stay on your device.'}</li>
          <li>Your location goes to HealthNet for the search. The map service only gets a spot rounded to about one kilometre. A typed area is sent to a place-name service.</li>
          <li>There are no accounts, no ads and no tracking.</li>
        </ul>
      </section>
  );
}
