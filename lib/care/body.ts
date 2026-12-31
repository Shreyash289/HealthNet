import { SETS } from './lexicon';
import { tokenize, wordSet } from './match';
import type { SpecialtyId } from './specialties';

/**
 * Colour works like the painted floor lines in a hospital: the part of the body you tap,
 * the doctor who treats it and the pins on the map share one colour.
 */
export type Tone = 'leaf' | 'marigold' | 'tangerine' | 'guava' | 'parrot' | 'jade' | 'cinnamon';

export type RegionId = 'head' | 'mind' | 'eyes' | 'ent' | 'teeth' | 'chest' | 'tummy' | 'back' | 'pelvis' | 'arms' | 'legs' | 'skin' | 'whole';
export interface Feeling { en: string; hi: string; us?: string }
export interface Region { id: RegionId; en: string; hi: string; tone: Tone; feelings: Feeling[]; words: string }

/** What people can tap, and the words each tap writes for them. Every phrase is checked by a test. */
export const REGIONS: Region[] = [
  { id: 'head', en: 'Head', hi: 'सिर', tone: 'tangerine', words: `${SETS.head} headache* migraine* forehead matha माथा sirdard सिरदर्द chakkar चक्कर dizz*`, feelings: [
    { en: 'headache', hi: 'सिर दर्द' }, { en: 'dizziness', hi: 'चक्कर आते हैं' }, { en: 'headache on one side with nausea', hi: 'आधे सिर में दर्द और जी मिचलाना' }, { en: 'forgetting things', hi: 'बातें भूल जाना' },
  ] },
  { id: 'eyes', en: 'Eyes', hi: 'आँखें', tone: 'leaf', words: `${SETS.eye} vision eyesight nazar नजर नज़र`, feelings: [
    { en: 'blurred vision', hi: 'धुंधला दिखता है' }, { en: 'red eyes', hi: 'आँख लाल है' }, { en: 'eye pain', hi: 'आँख में दर्द' }, { en: 'itchy and watery eyes', hi: 'आँखों में खुजली और पानी' },
  ] },
  { id: 'ent', en: 'Ear, nose, throat', hi: 'कान, नाक, गला', tone: 'marigold', words: `${SETS.ear} ${SETS.nose} ${SETS.throat} hearing tonsil* sinus*`, feelings: [
    { en: 'ear pain', hi: 'कान में दर्द' }, { en: 'sore throat', hi: 'गले में दर्द' }, { en: 'blocked nose', hi: 'नाक बंद है' }, { en: 'hearing loss', hi: 'कम सुनाई देता है' },
  ] },
  { id: 'teeth', en: 'Teeth and mouth', hi: 'दाँत और मुँह', tone: 'parrot', words: `${SETS.tooth} toothache* mouth munh muh मुंह मुँह`, feelings: [
    { en: 'toothache', hi: 'दाँत में दर्द' }, { en: 'bleeding gums', hi: 'मसूड़ों से खून' }, { en: 'mouth ulcers', hi: 'मुँह में छाले' },
  ] },
  { id: 'chest', en: 'Chest', hi: 'छाती', tone: 'guava', words: `${SETS.chest} ${SETS.breath} ${SETS.heart} cough* khansi khaansi खांसी खाँसी lung* breathless*`, feelings: [
    { en: 'cough', hi: 'खाँसी' }, { en: 'chest pain', hi: 'सीने में दर्द' }, { en: 'short of breath', hi: 'साँस फूलती है' }, { en: 'heart beating fast', hi: 'दिल की धड़कन तेज़' },
  ] },
  { id: 'tummy', en: 'Stomach', hi: 'पेट', tone: 'parrot', words: `${SETS.stomach} vomit* ulti उल्टी acidity acid heartburn gas गैस loose dast दस्त constipat* kabz कब्ज diarr*`, feelings: [
    { en: 'stomach ache', hi: 'पेट में दर्द' }, { en: 'acidity and gas', hi: 'एसिडिटी और गैस', us: 'heartburn' }, { en: 'vomiting', hi: 'उल्टी' }, { en: 'loose motions', hi: 'दस्त', us: 'diarrhea' }, { en: 'constipation', hi: 'कब्ज' },
  ] },
  { id: 'back', en: 'Back and neck', hi: 'कमर और गर्दन', tone: 'cinnamon', words: `${SETS.back} ${SETS.neck} backache*`, feelings: [
    { en: 'back pain', hi: 'कमर में दर्द' }, { en: 'neck pain', hi: 'गर्दन में दर्द' }, { en: 'back pain going down the leg', hi: 'कमर का दर्द पैर तक जाता है' },
  ] },
  { id: 'pelvis', en: 'Urine and periods', hi: 'पेशाब और माहवारी', tone: 'leaf', words: `${SETS.urine} period periods menstr* mahwari mahavari माहवारी piles bawasir बवासीर hemorrhoid* haemorrhoid*`, feelings: [
    { en: 'burning when passing urine', hi: 'पेशाब में जलन' }, { en: 'passing urine very often', hi: 'बार-बार पेशाब आता है' }, { en: 'painful periods', hi: 'माहवारी में दर्द' }, { en: 'piles', hi: 'बवासीर', us: 'hemorrhoids' },
  ] },
  { id: 'arms', en: 'Arms and hands', hi: 'हाथ और कंधा', tone: 'jade', words: 'arm arms hand hands finger* elbow* wrist* shoulder* haath hath hatho haathon ungli kandha kandhe kohni kalai हाथ हाथों उंगली उंगलियों कंधा कंधे कोहनी कलाई', feelings: [
    { en: 'shoulder pain', hi: 'कंधे में दर्द' }, { en: 'numb hand', hi: 'हाथ सुन्न हो जाता है' }, { en: 'elbow pain', hi: 'कोहनी में दर्द' }, { en: 'finger joints swollen', hi: 'उंगलियों के जोड़ों में सूजन' },
  ] },
  { id: 'legs', en: 'Legs and knees', hi: 'पैर और घुटने', tone: 'cinnamon', words: 'knee knees hip hips heel heels ankle* ghutna ghutne ghutno ghutnon edi घुटना घुटने घुटनों एड़ी varicose ' + SETS.leg, feelings: [
    { en: 'knee pain', hi: 'घुटने में दर्द' }, { en: 'heel pain', hi: 'एड़ी में दर्द' }, { en: 'swollen feet', hi: 'पैरों में सूजन' }, { en: 'varicose veins', hi: 'पैरों की नसें फूली हुई हैं' },
  ] },
  { id: 'skin', en: 'Skin and hair', hi: 'त्वचा और बाल', tone: 'guava', words: `${SETS.skin} rash* itch* khujli खुजली hair baal बाल pimple* acne muhase मुंहासे मुँहासे daane दाने`, feelings: [
    { en: 'skin rash', hi: 'त्वचा पर दाने' }, { en: 'itching', hi: 'खुजली' }, { en: 'hair fall', hi: 'बाल झड़ना', us: 'hair loss' }, { en: 'pimples', hi: 'मुँहासे' },
  ] },
  { id: 'mind', en: 'Mind and sleep', hi: 'मन और नींद', tone: 'marigold', words: 'sleep* insomnia neend nind नींद anxi* anxious worr* sad depress* mood mind mann मन udas* उदास* ghabrahat घबराहट tension stress*', feelings: [
    { en: 'cannot sleep', hi: 'नींद नहीं आती' }, { en: 'anxious all the time', hi: 'हर समय घबराहट' }, { en: 'feeling low', hi: 'मन उदास रहता है' }, { en: 'want to stop drinking alcohol', hi: 'शराब छोड़नी है' },
  ] },
  { id: 'whole', en: 'Fever and whole body', hi: 'बुखार और पूरा शरीर', tone: 'tangerine', words: `${SETS.fever} weak* tired* fatigue kamzori kamjori कमजोरी कमज़ोरी thakan थकान badan बदन thirst* pyaas प्यास`, feelings: [
    { en: 'fever', hi: 'बुखार' }, { en: 'body ache', hi: 'बदन दर्द' }, { en: 'weak and tired', hi: 'कमज़ोरी और थकान' }, { en: 'losing weight', hi: 'वज़न घट रहा है' }, { en: 'very thirsty', hi: 'बहुत प्यास लगती है' },
  ] },
];
export const region = (id: RegionId): Region => REGIONS.find((r) => r.id === id)!;

const finders = REGIONS.map((r) => ({ id: r.id, has: wordSet(r.words) }));
/** Which parts of the body someone has written about, so the figure can light them up while they type. */
export function regionsIn(text: string): RegionId[] {
  const tokens = tokenize(text);
  return finders.filter(({ has }) => tokens.some((t) => has(t.text))).map(({ id }) => id);
}

/** The colour of each doctor's board, and the part of the figure shown on it. */
export type Shot = RegionId | 'body' | 'bust' | 'hand' | 'neck';
export const LOOKS: Record<SpecialtyId, { tone: Tone; shot: Shot }> = {
  gp: { tone: 'leaf', shot: 'bust' }, paeds: { tone: 'marigold', shot: 'body' }, gynae: { tone: 'guava', shot: 'pelvis' }, ortho: { tone: 'cinnamon', shot: 'legs' },
  physio: { tone: 'jade', shot: 'arms' }, cardio: { tone: 'guava', shot: 'chest' }, pulmo: { tone: 'jade', shot: 'chest' }, gastro: { tone: 'parrot', shot: 'tummy' },
  neuro: { tone: 'tangerine', shot: 'head' }, psych: { tone: 'marigold', shot: 'mind' }, derm: { tone: 'guava', shot: 'skin' }, ent: { tone: 'marigold', shot: 'ent' },
  eye: { tone: 'leaf', shot: 'eyes' }, dental: { tone: 'parrot', shot: 'teeth' }, uro: { tone: 'leaf', shot: 'pelvis' }, nephro: { tone: 'tangerine', shot: 'back' },
  endo: { tone: 'marigold', shot: 'neck' }, rheum: { tone: 'jade', shot: 'hand' }, vascular: { tone: 'cinnamon', shot: 'legs' }, surgery: { tone: 'parrot', shot: 'tummy' },
  onco: { tone: 'leaf', shot: 'bust' },
};
/** Two boards side by side never share a colour. */
export function tonesFor(first: SpecialtyId, second?: SpecialtyId): [Tone, Tone] {
  const a = LOOKS[first].tone;
  const b = second ? LOOKS[second].tone : a;
  return [a, b !== a ? b : a === 'tangerine' ? 'jade' : 'tangerine'];
}

/** Adds a tapped phrase to what is already written, or takes it out again. */
export function togglePhrase(text: string, phrase: string): string {
  const parts = text.split(/\s*,\s*/).map((p) => p.trim()).filter(Boolean);
  const same = (p: string) => p.toLowerCase() === phrase.toLowerCase();
  return (hasPhrase(text, phrase) ? parts.filter((p) => !same(p)) : [...parts, phrase]).join(', ');
}
export const hasPhrase = (text: string, phrase: string) => text.split(',').some((p) => p.trim().toLowerCase() === phrase.toLowerCase());

const SERVICE_TONES: Record<string, Tone> = { hospital: 'guava', government: 'leaf', janaushadhi: 'parrot', pharmacy: 'jade', blood: 'cinnamon', lab: 'marigold', urgent: 'tangerine' };
/** The colour for anything people can search for on the map. */
export const toneOf = (type: string): Tone => (Object.hasOwn(LOOKS, type) ? LOOKS[type as SpecialtyId].tone : SERVICE_TONES[type] ?? 'leaf');
