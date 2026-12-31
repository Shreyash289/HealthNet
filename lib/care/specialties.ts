export interface Specialty {
  en: string;
  hi: string;
  /** What the doctor looks after, in everyday words. */
  aboutEn: string;
  aboutHi: string;
  /** What to type into a map search. */
  search: string;
  /** Matches OpenStreetMap `healthcare:speciality` values. */
  tag: RegExp;
  /** Matches the names Indian clinics and hospitals use. */
  name: RegExp;
}

/** Order matters only for ties: the first stop in Indian practice comes first. */
export const SPECIALTIES = {
  gp: {
    en: 'General physician', hi: 'जनरल फिजिशियन',
    aboutEn: 'Fever, infections and anything you are not sure about', aboutHi: 'बुखार, संक्रमण और जब समझ न आए कि किसे दिखाएँ',
    search: 'general physician', tag: /^(general|internal|family|general_medicine|community)$/,
    name: /general (physician|practi|medicine)|family (clinic|doctor|physician|medicine|practice|health)|primary care|internal medicine|physician|poly ?clinic|mohalla|health (centre|center|post)|\bp\.?h\.?c\b|\bc\.?h\.?c\b|dispensary|nursing home|medical cent(re|er)/i,
  },
  paeds: {
    en: 'Paediatrician', hi: 'बाल रोग विशेषज्ञ',
    aboutEn: 'Babies and children', aboutHi: 'शिशु और बच्चे',
    search: 'child specialist paediatrician', tag: /paediatric(?!.*dent)|pediatric(?!.*dent)|neonat/,
    name: /child|\bpa?ed(ia|s\b)|\bbab(y|ies)|\bkids?\b|shishu|\bbal\b|neonat|बाल|शिशु/i,
  },
  gynae: {
    en: 'Gynaecologist', hi: 'स्त्री रोग विशेषज्ञ',
    aboutEn: 'Periods, pregnancy and women’s health', aboutHi: 'माहवारी, गर्भावस्था और महिलाओं का स्वास्थ्य',
    search: 'gynaecologist', tag: /gyna?ecolog|obstetric|fertility|perinat/,
    name: /matern|gyna?ec|\bob[ /-]?gyn|birth cent|\bwom[ae]n|mahila|\bmother|obstet|prasuti|\bivf\b|fertility|महिला|प्रसूति/i,
  },
  ortho: {
    en: 'Orthopaedic doctor', hi: 'हड्डी रोग विशेषज्ञ',
    aboutEn: 'Bones, joints, back and injuries', aboutHi: 'हड्डी, जोड़, कमर और चोट',
    search: 'orthopaedic doctor', tag: /orthopa?edic|^joint|trauma|spine/,
    name: /ortho(?!do|ti)|\bbones?\b|\bjoints?\b|fracture|\bspine|haddi|हड्डी/i,
  },
  physio: {
    en: 'Physiotherapist', hi: 'फिजियोथेरेपिस्ट',
    aboutEn: 'Stiffness, muscle strain and recovery after injury', aboutHi: 'अकड़न, मांसपेशी में खिंचाव और चोट के बाद की कसरत',
    search: 'physiotherapist', tag: /physiotherap|physical_therap|physiatry|rehabilitation/, name: /physio|physical therap|sports medicine|rehab/i,
  },
  cardio: {
    en: 'Cardiologist', hi: 'हृदय रोग विशेषज्ञ',
    aboutEn: 'Heart and blood pressure', aboutHi: 'दिल और ब्लड प्रेशर',
    search: 'cardiologist', tag: /cardio/, name: /\bheart\b|cardi(ac|o)|hriday|हृदय/i,
  },
  pulmo: {
    en: 'Chest specialist', hi: 'छाती रोग विशेषज्ञ',
    aboutEn: 'Lungs, breathing, asthma and long coughs', aboutHi: 'फेफड़े, साँस, दमा और लंबी खाँसी',
    search: 'pulmonologist chest specialist', tag: /pulmon|respirat|chest/, name: /\bchest\b|pulmo|\blungs?\b|asthma|respirat|\bt\.?b\.? (hosp|clinic|cent)/i,
  },
  gastro: {
    en: 'Gastroenterologist', hi: 'पेट रोग विशेषज्ञ',
    aboutEn: 'Stomach, digestion and liver', aboutHi: 'पेट, पाचन और लिवर',
    search: 'gastroenterologist', tag: /gastro|hepatolog/, name: /gastro|\bliver\b|digestive/i,
  },
  neuro: {
    en: 'Neurologist', hi: 'न्यूरोलॉजिस्ट (दिमाग और नस)',
    aboutEn: 'Headaches, nerves, fits and memory', aboutHi: 'सिरदर्द, नसें, दौरे और याददाश्त',
    search: 'neurologist', tag: /neurolog|neuropsych|neurosurg/, name: /neuro|\bbrain\b/i,
  },
  psych: {
    en: 'Psychiatrist', hi: 'मनोरोग विशेषज्ञ',
    aboutEn: 'Mood, anxiety, sleep and addiction', aboutHi: 'मन, चिंता, नींद और नशे की लत',
    search: 'psychiatrist', tag: /psychiatr|psychother|cognitive|behavio/, name: /psych|\bmind\b|mental health|behavioral health|\bmanas\b|de-? ?addiction|nasha mukti|मनो/i,
  },
  derm: {
    en: 'Skin specialist', hi: 'त्वचा रोग विशेषज्ञ',
    aboutEn: 'Skin, hair, nails and sexually transmitted infections', aboutHi: 'त्वचा, बाल, नाखून और यौन संक्रमण',
    search: 'dermatologist skin specialist', tag: /dermato|venereolog/, name: /\bskin\b|dermat|derma|त्वचा/i,
  },
  ent: {
    en: 'ENT specialist', hi: 'कान, नाक, गला विशेषज्ञ',
    aboutEn: 'Ear, nose and throat', aboutHi: 'कान, नाक और गला',
    search: 'ENT specialist', tag: /otolaryng|^ent$|ear_nose/, name: /\be\.?\s?n\.?\s?t\b|\bear\b|otolaryn|कान/i,
  },
  eye: {
    en: 'Eye specialist', hi: 'नेत्र रोग विशेषज्ञ',
    aboutEn: 'Eyes and eyesight', aboutHi: 'आँखें और नज़र',
    search: 'eye specialist', tag: /ophthalm|optometr|retina/, name: /\beyes?\b|netra|nethra|opht?hal|drishti|retina|\bvision\b|optomet|नेत्र/i,
  },
  dental: {
    en: 'Dentist', hi: 'दंत चिकित्सक',
    aboutEn: 'Teeth, gums and mouth', aboutHi: 'दाँत, मसूड़े और मुँह',
    search: 'dentist', tag: /dent|orthodon|implantolog|stomatolog|maxillo/, name: /dent(al|ist)|\bdentz?\b|tooth|teeth|orthodon|दंत|दांत/i,
  },
  uro: {
    en: 'Urologist', hi: 'मूत्र रोग विशेषज्ञ',
    aboutEn: 'Urine, stones, prostate and men’s health', aboutHi: 'पेशाब, पथरी, प्रोस्टेट और पुरुषों का स्वास्थ्य',
    search: 'urologist', tag: /^urolog|androlog/, name: /\buro|androlog|kidney stone|stone (clinic|cent)/i,
  },
  nephro: {
    en: 'Kidney specialist', hi: 'गुर्दा रोग विशेषज्ञ',
    aboutEn: 'Kidney disease and dialysis', aboutHi: 'किडनी की बीमारी और डायलिसिस',
    search: 'nephrologist', tag: /nephrolog|dialysis/, name: /nephro|\bkidney\b|dialysis|\brenal\b/i,
  },
  endo: {
    en: 'Diabetes and hormone specialist', hi: 'मधुमेह और हार्मोन विशेषज्ञ',
    aboutEn: 'Sugar, thyroid, weight and hormones', aboutHi: 'शुगर, थायराइड, वज़न और हार्मोन',
    search: 'endocrinologist diabetologist', tag: /endocrin|diabet/, name: /diabet|endocrin|thyroid/i,
  },
  rheum: {
    en: 'Rheumatologist', hi: 'गठिया रोग विशेषज्ञ',
    aboutEn: 'Arthritis and swelling in many joints', aboutHi: 'गठिया और कई जोड़ों में सूजन',
    search: 'rheumatologist', tag: /rheumat/, name: /rheumat|arthritis/i,
  },
  vascular: {
    en: 'Vascular surgeon', hi: 'वैस्कुलर सर्जन (नसों के सर्जन)',
    aboutEn: 'Varicose veins and blood flow in the legs', aboutHi: 'वैरिकोज़ वेन्स और पैरों में खून का बहाव',
    search: 'vascular surgeon varicose veins', tag: /vascular_surg|angiolog|phlebolog/, name: /vascular|varicose|\bveins?\b/i,
  },
  surgery: {
    en: 'General surgeon', hi: 'जनरल सर्जन',
    aboutEn: 'Piles, hernia, lumps and appendix', aboutHi: 'बवासीर, हर्निया, गाँठ और अपेंडिक्स',
    search: 'general surgeon', tag: /^(surgery|general_surgery|abdominal_surgery|proctology)$/, name: /\bsurgical\b|\bpiles\b|laparo|hernia|procto/i,
  },
  onco: {
    en: 'Cancer specialist', hi: 'कैंसर रोग विशेषज्ञ',
    aboutEn: 'Cancer diagnosis and treatment', aboutHi: 'कैंसर की जाँच और इलाज',
    search: 'cancer hospital oncologist', tag: /oncolog|radiotherap/, name: /cancer|\bonco|कैंसर/i,
  },
} satisfies Record<string, Specialty>;

export type SpecialtyId = keyof typeof SPECIALTIES;
export const SPECIALTY_IDS = Object.keys(SPECIALTIES) as SpecialtyId[];
export const isSpecialty = (v: unknown): v is SpecialtyId => typeof v === 'string' && Object.hasOwn(SPECIALTIES, v);

/** What each doctor is called in the United States, where it differs. */
const IN_THE_US: Partial<Record<SpecialtyId, { en?: string; aboutEn?: string; search?: string }>> = {
  gp: { en: 'Primary care doctor', search: 'primary care doctor' },
  paeds: { en: 'Pediatrician', search: 'pediatrician' },
  gynae: { en: 'OB-GYN', search: 'obgyn' },
  ortho: { en: 'Orthopedic doctor', search: 'orthopedic doctor' },
  physio: { en: 'Physical therapist', search: 'physical therapist' },
  cardio: { search: 'cardiologist' },
  pulmo: { en: 'Lung specialist', search: 'pulmonologist' },
  neuro: { aboutEn: 'Headaches, nerves, seizures and memory' },
  derm: { en: 'Dermatologist', search: 'dermatologist' },
  eye: { en: 'Eye doctor', search: 'eye doctor' },
  uro: { aboutEn: 'Urinary problems, stones, prostate and men’s health' },
  endo: { en: 'Endocrinologist', aboutEn: 'Diabetes, thyroid, weight and hormones', search: 'endocrinologist' },
  surgery: { aboutEn: 'Hemorrhoids, hernia, lumps and appendix' },
};
export function specialty(id: SpecialtyId, country: 'in' | 'us' = 'in') {
  const { en, hi, aboutEn, aboutHi, search } = SPECIALTIES[id];
  return { en, hi, aboutEn, aboutHi, search, ...(country === 'us' && IN_THE_US[id]) };
}
