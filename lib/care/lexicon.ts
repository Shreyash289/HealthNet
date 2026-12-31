import type { SpecialtyId } from './specialties';

/** Words that mean the same thing for matching. English, then Hinglish, then Hindi. */
export const SETS = {
  pain: 'pain* ache* aching hurt* sore soreness cramp* discomfort tender spasm* dard drd dukh* dukhta dukhti taklif takleef pida peeda दर्द दुख* तकलीफ पीड़ा',
  swell: 'swell* swollen sujan soojan suj* सूजन सूज*',
  burn: 'burn burning burns stinging sting jalan jalta jalti जलन',
  chest: 'chest seene sine seena chhati chati छाती सीने सीना',
  stomach: 'stomach tummy belly abdomen abdominal abdomin pet paet pait पेट',
  head: 'head sar sirr सिर सर',
  back: 'back backbone spine kamar peeth pith कमर पीठ',
  neck: 'neck gardan गर्दन',
  throat: 'throat gala gale galaa गला गले',
  ear: 'ear ears kaan kan kaano कान कानों',
  nose: 'nose nasal naak nak नाक',
  eye: 'eye eyes aankh aankhon ankh aankhe aankhen ankhon ankhe आंख आंखों आंखें आंखे',
  tooth: 'tooth teeth gum gums molar daant dant daanto danto masude masudo दांत दांतों मसूड़े मसूड़ों',
  joint: 'joint joints knee knees elbow* shoulder shoulders ankle ankles wrist* kalai kohni कलाई hip hips heel heels ghutna ghutne ghutno ghutnon jod jodo jodon kandha kandhe edi घुटना घुटने घुटनों जोड़ जोड़ों कंधा कंधे कोहनी एड़ी',
  limb: 'leg legs foot feet calf calves thigh thighs arm arms hand hands finger fingers limb limbs toe toes pair pairo pairon paon taang haath hath ungli पैर पैरों पांव टांग हाथ हाथों उंगली',
  leg: 'leg legs foot feet calf calves thigh thighs pair pairo pairon paon taang पैर पैरों पांव टांग टांगों',
  skin: 'skin twacha tvacha chamdi chamri त्वचा चमड़ी',
  urine: 'urine urin* pee peeing peed urinat* peshab pishab peshaab पेशाब',
  stool: 'stool stools motion motions poop potty latrine faeces feces rectum anus mal टट्टी मल लैट्रिन पॉटी',
  blood: 'blood bloody bleed* khoon khun खून रक्त',
  breath: 'breath* breathe breathing saans sans saas सांस श्वास',
  fever: 'fever fevers feverish bukhar bukhaar bukar temperature taap बुखार ताप ज्वर',
  bad: 'severe severely sudden suddenly unbearable extreme extremely excruciating worst intense tez bahut zyada achanak तेज बहुत ज्यादा अचानक असहनीय',
  hard: 'hard hardly trouble difficult difficulty struggl* problem problems unable cant cannot dikkat mushkil pareshani taklif takleef दिक्कत मुश्किल परेशानी तकलीफ',
  no: 'no not cant cannot nahi nahin nhi नहीं नही',
  less: 'loss lost lose losing less low reduced poor weak weaker worse worsening kam kamzor kamjor dhundhla dhundla कम कमजोर धुंधला',
  heart: 'heart heartbeat dil dhadkan दिल धड़कन',
  child: 'child children kid baby babies infant newborn toddler bacha bachcha bachche bache bachchi bachi bachhe shishu navjat बच्चा बच्चे बच्ची शिशु नवजात',
  pregnant: 'pregnant pregnancy garbhvati garbhwati garbhavati hamila गर्भवती गर्भावस्था प्रेग्नेंट प्रेगनेंसी',
} as const;

export interface Concept {
  id: string;
  en: string;
  hi: string;
  match: string[];
  to: Partial<Record<SpecialtyId, number>>;
  /** Concepts this one explains away, so the same words are not counted twice. */
  replaces?: string[];
}

export const CONCEPTS: Concept[] = [
  // Whole body
  { id: 'fever', en: 'fever', hi: 'बुखार', match: ['@fever', 'burning up', 'high temperature'], to: { gp: 3 } },
  { id: 'chills', en: 'chills', hi: 'ठंड लगना', match: ['chill*', 'shiver*', 'thand lag*', 'kampkampi', 'kapkapi', 'कंपकंपी', 'ठंड लग*'], to: { gp: 1.5 } },
  { id: 'body_ache', en: 'body ache', hi: 'बदन दर्द', match: ['body @pain', 'badan @pain', 'badan ~ @pain', 'muscle* ~ @pain', 'achy', 'बदन ~ @pain', 'शरीर ~ @pain', 'sharir ~ @pain'], to: { gp: 1.5 } },
  { id: 'weakness', en: 'weakness or tiredness', hi: 'कमज़ोरी या थकान', match: ['tired*', 'fatigue*', 'weak', 'weakness', 'exhaust*', 'letharg*', 'low energy', 'kamzori', 'kamjori', 'kamjor', 'kamzor', 'thakan', 'thakaan', 'thakawat', 'कमजोरी', 'कमजोर', 'थकान', 'थकावट'], to: { gp: 1 } },
  { id: 'cold', en: 'cold or runny nose', hi: 'सर्दी-जुकाम', match: ['sneez*', 'runny nose', 'nose running', '@nose ~ beh*', '@nose ~ runn*', 'stuffy nose', 'congest*', 'common cold', 'cold cough', 'cold and cough', 'have cold', 'a cold', 'jukam', 'zukam', 'jukaam', 'zukaam', 'sardi', 'chheenk*', 'chhink*', 'जुकाम', 'सर्दी', 'छींक*', 'नाक बह*'], to: { gp: 2, ent: 1.5 } },
  { id: 'cough', en: 'cough', hi: 'खाँसी', match: ['cough*', 'khansi', 'khaansi', 'khasi', 'khaasi', 'phlegm', 'sputum', 'mucus', 'mucous', 'mucoid', 'balgam', 'kaf', 'खांसी', 'बलगम', 'कफ'], to: { pulmo: 1.5, gp: 1.5 } },
  { id: 'appetite', en: 'loss of appetite', hi: 'भूख न लगना', match: ['@less appetite', 'no appetite', 'dont want eat', 'dont feel eating', 'bhook nahi', 'bhukh nahi', 'bhook kam', 'भूख नहीं', 'भूख कम'], to: { gp: 1, gastro: 0.5 } },
  { id: 'vomiting', en: 'vomiting or nausea', hi: 'उल्टी या मतली', match: ['vomit*', 'nause*', 'throw up', 'throwing up', 'queasy', 'sick to my stomach', 'ulti', 'ultee', 'ultiyan', 'ji machal*', 'matli', 'उल्टी', 'उल्टियां', 'मतली', 'जी मिचल*', 'जी मचल*'], to: { gp: 1, gastro: 1 } },
  { id: 'diarrhoea', en: 'loose motions', hi: 'दस्त', match: ['diarrh*', 'loose motion*', 'loose stool*', 'dast', 'pet kharab', 'dysentery', 'food poisoning', 'दस्त', 'पेट खराब', 'पेचिश'], to: { gp: 2.5, gastro: 1.5 } },
  { id: 'weight_loss', en: 'weight loss', hi: 'वज़न घटना', replaces: ['weight_gain'], match: ['lost weight', 'lost lot weight', 'weight loss', 'losing weight', 'weight reducing', 'vajan kam', 'wajan kam', 'vajan ghat*', 'वजन कम', 'वजन घट*'], to: { gp: 1.5, endo: 1, onco: 0.5 } },
  { id: 'infection', en: 'dengue, malaria or typhoid', hi: 'डेंगू, मलेरिया या टाइफाइड', match: ['dengue', 'malaria', 'typhoid', 'chikungunya', 'chicken pox', 'chickenpox', 'measles', 'mumps', 'viral', 'covid', 'flu', 'डेंगू', 'मलेरिया', 'टाइफाइड', 'चिकनगुनिया', 'चेचक', 'खसरा', 'वायरल'], to: { gp: 4 } },
  { id: 'behind_eyes', en: 'pain behind the eyes', hi: 'आँखों के पीछे दर्द', match: ['behind @eye', 'backof @eye', 'aankhon ke peeche', 'आंखों के पीछे'], to: { gp: 2 }, replaces: ['eye', 'back_pain'] },
  { id: 'glands', en: 'swollen glands', hi: 'गिल्टियाँ', match: ['swollen lymph*', 'lymph node*', 'swollen gland*', 'gilti', 'गिल्टी', 'गिल्टियां'], to: { gp: 2 } },
  { id: 'medicine_reaction', en: 'a possible reaction to a medicine', hi: 'दवा का असर', match: ['metallic taste', 'side effect*', 'reaction ~ medic*', 'reaction ~ dawa*', 'taking ~ medication', 'taking ~ medicine', 'after ~ medicine', 'dawai se', 'दवा से', 'दवाई से'], to: { gp: 2 } },
  { id: 'checkup', en: 'a general check-up', hi: 'सामान्य जाँच', match: ['checkup', 'check up', 'full body', 'vaccin*', 'medical certificate', 'जांच', 'टीका'], to: { gp: 3 } },

  // Chest and breathing
  { id: 'breathless', en: 'trouble breathing', hi: 'साँस लेने में तकलीफ़', match: ['breathless*', '@hard @breath', '@hard time @breath', '@hard ~ @breath', 'short* breath', 'catch breath', 'enough air', '@breath ~ phool*', '@breath ~ ful*', '@breath ~ फूल*', '@breath nahi aa*', '@breath nahi le*', '@breath नहीं आ*', '@breath नहीं ले*', 'dam ghut*', 'दम घुट*'], to: { pulmo: 3, cardio: 1.5 } },
  { id: 'asthma', en: 'wheezing or asthma', hi: 'दमा या घरघराहट', match: ['wheez*', 'asthma*', 'inhaler', 'dama', 'दमा', 'अस्थमा'], to: { pulmo: 3.5 } },
  { id: 'long_cough', en: 'a cough lasting weeks', hi: 'हफ़्तों से खाँसी', match: ['cough* ~ week*', 'cough* ~ month*', 'cough* ~ wont', 'khansi ~ hafte', 'khansi ~ hafton', 'khansi ~ mahin*', 'खांसी ~ हफ्त*', 'खांसी ~ महीन*'], to: { pulmo: 2 } },
  { id: 'tb', en: 'tuberculosis', hi: 'टीबी', match: ['tb', 'tuberculosis', 'टीबी', 'क्षय'], to: { pulmo: 4 } },
  { id: 'chest_pain', en: 'chest pain', hi: 'सीने में दर्द', match: ['@chest ~ @pain', '@chest ~ pressure', '@chest ~ tight*', '@chest ~ heav*', '@chest ~ bhari*', '@chest ~ भारी*'], to: { cardio: 3 } },
  { id: 'palpitations', en: 'fast or irregular heartbeat', hi: 'दिल की तेज़ धड़कन', match: ['palpitat*', '@heart ~ rac*', '@heart ~ fast', '@heart ~ pound*', '@heart ~ irregular', '@heart ~ flutter*', '@heart ~ tez', '@heart ~ badh*', '@heart ~ तेज', '@heart ~ बढ़*'], to: { cardio: 3 } },
  { id: 'blood_pressure', en: 'blood pressure', hi: 'ब्लड प्रेशर', match: ['blood pressure', 'bp', 'hypertension', 'cholesterol', 'बीपी', 'ब्लड प्रेशर', 'रक्तचाप', 'कोलेस्ट्रॉल'], to: { cardio: 2.5, gp: 2 } },
  { id: 'heart_disease', en: 'a heart condition', hi: 'दिल की बीमारी', match: ['heart disease', 'heart problem', 'heart patient', 'heart valve', 'heart block*', 'angioplasty', 'stent', 'pacemaker', 'dil bimari', 'dil ki bimari', 'दिल की बीमारी', 'हृदय रोग'], to: { cardio: 5 } },
  { id: 'leg_swelling', en: 'swelling in the feet', hi: 'पैरों में सूजन', match: ['@leg ~ @swell'], to: { cardio: 1, nephro: 1, gp: 1.5 } },
  { id: 'snoring', en: 'snoring', hi: 'खर्राटे', match: ['snor*', 'sleep apnea', 'sleep apnoea', 'kharrat*', 'खर्राट*'], to: { ent: 2.5, pulmo: 2.5 } },

  // Stomach
  { id: 'stomach_pain', en: 'stomach pain', hi: 'पेट दर्द', match: ['@stomach ~ @pain', 'stomachache*', 'stomach upset', '@stomach ~ marod*', 'पेट ~ मरोड़*'], to: { gastro: 3, gp: 1.5 } },
  { id: 'acidity', en: 'acidity, gas or indigestion', hi: 'एसिडिटी, गैस या अपच', match: ['acid*', 'heartburn', 'reflux', 'gas', 'gassy', 'gais', 'indigest*', 'digest*', 'bloat*', 'burp*', 'belch*', '@chest ~ @burn', '@stomach ~ @burn', 'dakar', 'dakaar', 'apach', 'badhazmi', 'badhajmi', 'sour taste', 'bad taste', 'bad aftertaste', 'terrible taste', 'full after eating', 'antacid*', 'bitter ~ mouth', 'sour ~ mouth', 'sour aftertaste', '@throat ~ @burn',  'ulcer stomach', 'एसिडिटी', 'गैस', 'डकार', 'अपच', 'बदहजमी'], to: { gastro: 3 } },
  { id: 'constipation', en: 'constipation', hi: 'कब्ज़', match: ['constipat*', 'kabz', 'kabj', 'qabz', 'कब्ज'], to: { gastro: 2.5, gp: 0.5 } },
  { id: 'swallowing', en: 'trouble swallowing', hi: 'निगलने में तकलीफ़', match: ['@hard ~ swallow*', 'swallow* ~ @pain', 'food ~ stuck', 'stuck @throat', 'nigal*', 'निगल*'], to: { gastro: 2, ent: 1.5 } },
  { id: 'jaundice', en: 'jaundice or a liver problem', hi: 'पीलिया या लिवर की समस्या', match: ['jaundice', 'piliya', 'peeliya', 'पीलिया', '@skin ~ yellow*', '@eye ~ yellow*', '@eye ~ peel*', '@eye ~ पील*', 'yellow @skin', 'liver', 'लिवर', 'jigar', 'hepatitis'], to: { gastro: 5 }, replaces: ['eye'] },
  { id: 'blood_stool', en: 'blood in the stool', hi: 'मल में खून', match: ['@blood ~ @stool'], to: { gastro: 3, surgery: 2.5 } },
  { id: 'piles', en: 'piles or fissure', hi: 'बवासीर', match: ['piles', 'haemorrhoid*', 'hemorrhoid*', 'fissure', 'fistula', 'bawasir', 'bavasir', 'babasir', 'bhagandar', 'बवासीर', 'भगंदर'], to: { surgery: 4.5, gastro: 1.5 } },
  { id: 'surgical_belly', en: 'hernia, appendix or gallstones', hi: 'हर्निया, अपेंडिक्स या पित्त की पथरी', match: ['hernia', 'appendi*', 'gallstone*', 'gall bladder', 'gallbladder', 'pitt ki pathri', 'pit ki pathri', 'हर्निया', 'अपेंडि*', 'पित्त ~ पथरी'], to: { surgery: 5, gastro: 2 }, replaces: ['stone'] },

  // Bones, joints and muscles
  { id: 'joint_pain', en: 'joint pain', hi: 'जोड़ों में दर्द', match: ['@joint ~ @pain', '@joint ~ @swell', '@joint ~ stiff*', '@joint ~ stuck', '@joint ~ akad*', '@joint ~ अकड़*', 'cant lift arm', 'cannot lift arm'], to: { ortho: 3, rheum: 1.5 } },
  { id: 'arthritis', en: 'arthritis or stiffness in many joints', hi: 'गठिया', match: ['arthrit*', 'rheumat*', 'morning ~ stiff*', 'all joints', 'every joint', 'uric acid', 'gout', 'gathiya', 'gathia', 'lupus', 'गठिया', 'यूरिक एसिड'], to: { rheum: 3.5, ortho: 2 } },
  { id: 'back_pain', en: 'back pain', hi: 'कमर दर्द', match: ['@back ~ @pain', 'backache*', 'कमर दर्द'], to: { ortho: 3, physio: 1 } },
  { id: 'neck_pain', en: 'neck pain or stiffness', hi: 'गर्दन में दर्द या अकड़न', match: ['@neck ~ @pain', '@neck ~ stiff*', '@neck ~ tight*', '@neck ~ akad*', '@neck ~ अकड़*'], to: { ortho: 2.5, physio: 1, neuro: 0.5 } },
  { id: 'spine', en: 'a slipped disc or cervical problem', hi: 'स्लिप डिस्क या सर्वाइकल', match: ['slip* disc', 'slip* disk', 'sciatica', 'spondyl*', 'cervical', 'herniated disc', 'स्लिप डिस्क', 'सर्वाइकल', 'सायटिका'], to: { ortho: 3.5, neuro: 2, physio: 1 } },
  { id: 'injury', en: 'a bone or joint injury', hi: 'हड्डी या जोड़ की चोट', match: ['fractur*', 'broke* ~ bone*', 'broke* ~ @limb', 'broke* ~ @joint', 'bone ~ @pain', 'haddi*', 'haddi ~ toot*', 'dislocat*', 'ligament', 'sprain*', 'twisted @joint', 'moch', 'हड्डी', 'मोच', 'फ्रैक्चर', '@limb ~ chot', '@limb ~ चोट', '@joint ~ chot', '@joint ~ चोट'], to: { ortho: 4 } },
  { id: 'muscle_strain', en: 'a pulled or stiff muscle', hi: 'मांसपेशी में खिंचाव', match: ['muscle pull*', 'pulled muscle', 'muscle strain', 'strain* muscle', 'posture', 'frozen shoulder', 'nas chadh*', 'nas chad*', 'नस चढ़*'], to: { physio: 3, ortho: 2 } },
  { id: 'limb_pain', en: 'pain in the arm or leg', hi: 'हाथ या पैर में दर्द', match: ['@limb ~ @pain'], to: { ortho: 2 } },
  { id: 'varicose', en: 'swollen or twisted veins', hi: 'नसों का फूलना', match: ['varicose', 'vericose', '@leg ~ vein*', 'vein* ~ swollen', 'vein* ~ bulg*', 'vein* ~ visible', 'vein* ~ protrud*', 'vein* ~ stand', 'vein* ~ red', 'swollen blood vessel*', 'blood vessel* ~ protrud*', 'blood vessel* ~ bulg*', 'blood vessel* ~ visible', 'blood vessel* ~ @leg', 'nas* ~ phool*', 'वैरिकोज', 'नस* ~ फूल*'], to: { vascular: 6 }, replaces: ['limb_pain', 'leg_swelling'] },
  { id: 'standing_legs', en: 'legs that hurt after standing', hi: 'खड़े रहने पर पैरों में दर्द', match: ['@leg ~ stand', '@leg ~ standing', '@leg ~ bruis*', '@leg ~ khade', 'calf ~ cramp*', 'calves ~ cramp*', 'legs ~ cramp*'], to: { vascular: 2.5 } },

  // Brain, nerves and mind
  { id: 'headache', en: 'headache', hi: 'सिरदर्द', match: ['headache*', '@head ~ @pain', 'sir dard', 'sir dukh*', 'sir phat*', 'sirdard', 'sardard', 'सिरदर्द', 'सरदर्द'], to: { neuro: 2.5, gp: 1.5 } },
  { id: 'migraine', en: 'migraine', hi: 'माइग्रेन', match: ['migrain*', 'half head', 'light hurts', 'aadha sir', 'आधे सिर', 'aadhasisi', 'adhkapari', 'माइग्रेन', 'आधासीसी', 'sensitiv* ~ light', 'light ~ bother*', 'headache* ~ vision', 'headache* ~ eyesight', 'headache* ~ recurr*', 'headache* ~ regular'], to: { neuro: 3 } },
  { id: 'dizziness', en: 'dizziness', hi: 'चक्कर आना', match: ['dizz*', 'giddi*', 'lighthead*', 'light head*', 'woozy', 'unstead*', 'off balance', 'balance ~ @hard', 'balance ~ off', 'lose balance', 'losing balance', 'chakkar', 'chakar', 'चक्कर'], to: { neuro: 1.5, gp: 1.5, ent: 1 } },
  { id: 'vertigo', en: 'the room spinning', hi: 'सब कुछ घूमता हुआ लगना', match: ['vertigo', 'room spin*', 'everything spin*', 'spinning', 'sab ghoom*', 'sab ghum*', 'वर्टिगो', 'घूमता'], to: { ent: 2.5, neuro: 2 } },
  { id: 'numbness', en: 'numbness or tingling', hi: 'सुन्नपन या झनझनाहट', match: ['numb', 'numbness', 'tingl*', 'pins needles', 'sunn', 'sun ho', 'sunnpan', 'jhunjhun*', 'jhanjhan*', 'सुन्न*', 'झुनझुन*', 'झनझन*'], to: { neuro: 2.5, ortho: 0.5, endo: 0.5 } },
  { id: 'fits', en: 'fits', hi: 'दौरे', match: ['epilep*', 'seizure*', 'convuls*', 'mirgi', 'daura', 'daure', 'fits', 'मिर्गी', 'दौरा', 'दौरे'], to: { neuro: 5 } },
  { id: 'memory', en: 'memory problems', hi: 'याददाश्त की समस्या', match: ['memory', 'forgetful*', 'forgetting', 'forgets', 'dementia', 'alzheimer*', 'yaaddasht', 'yaadasht', 'yaad nahi', 'bhool jaat*', 'bhul jaat*', 'bhul jana', 'bhool jana', 'याददाश्त', 'याद नहीं', 'भूल जात*', 'भूल जाना'], to: { neuro: 3, psych: 1 } },
  { id: 'tremor', en: 'shaking hands', hi: 'हाथ काँपना', match: ['tremor*', '@limb ~ shak*', 'trembl*', 'parkinson*', '@limb ~ kaamp*', '@limb ~ kanp*', '@limb ~ कांप*'], to: { neuro: 3 } },
  { id: 'paralysis', en: 'paralysis', hi: 'लकवा', match: ['paralys*', 'paralyz*', 'lakwa', 'laqwa', 'lakva', 'stroke', 'लकवा'], to: { neuro: 5 } },
  { id: 'low_mood', en: 'anxiety or low mood', hi: 'घबराहट या उदासी', match: ['anxi*', 'panic*', 'depress*', 'sadness', 'feel sad', 'feeling sad', 'feel low', 'feeling low', 'low mood', 'hopeless*', 'melancholy', 'stress', 'stressed', 'tension', 'overthink*', 'mood swing*', 'nervous*', 'crying', 'ghabrahat', 'ghabrahaat', 'bechaini', 'udaas*', 'udas*', 'chinta', 'mann nahi lag*', 'man nahi lag*', 'rona aata', 'घबराहट', 'बेचैनी', 'उदास*', 'चिंता', 'तनाव', 'अवसाद', 'डिप्रेशन', 'मन नहीं लग*', 'रोना आता'], to: { psych: 3.5 } },
  { id: 'sleep', en: 'trouble sleeping', hi: 'नींद न आना', match: ['insomnia', 'cant sleep', 'cannot sleep', 'unable sleep', 'not sleeping', 'dont sleep', 'trouble sleeping', 'difficulty sleeping', 'sleepless*', 'neend nahi', 'neend nahin', 'nind nahi', 'नींद नहीं'], to: { psych: 2, gp: 0.5 } },
  { id: 'addiction', en: 'alcohol or drug dependence', hi: 'शराब या नशे की लत', match: ['alcohol*', 'addict*', 'quit smoking', 'quit drinking', 'stop drinking', 'drinking problem', 'withdrawal', 'sharab', 'nasha', 'nashe', 'शराब', 'नशा', 'नशे'], to: { psych: 4 } },
  { id: 'psychosis', en: 'seeing or hearing things others do not', hi: 'आवाज़ें सुनाई देना', match: ['hallucinat*', 'hearing voices', 'hear voices', 'voices in head', 'paranoi*', 'schizo*', 'bipolar', 'ocd', 'awaazein sunai', 'आवाजें सुनाई'], to: { psych: 5 } },

  // Skin
  { id: 'rash', en: 'a skin problem', hi: 'त्वचा की समस्या', match: ['rash*', 'itch*', 'pimple*', 'acne', 'breakout*', 'eczema', 'psoria*', 'ringworm', 'fungal', 'scabies', 'hives', 'vitiligo', 'pigment*', 'blister*', 'scaly', 'scales', 'red spot*', 'red patch*', 'patches', 'sores', 'a sore', 'crusted', 'crusty', 'ooz*', 'weeping fluid', 'yeast infection*', 'eruption*', '@skin ~ dry', '@skin ~ red', '@skin ~ peel*', '@skin ~ flak*', '@skin ~ infect*', '@skin ~ problem*', '@skin ~ spot*', '@skin ~ allerg*', 'khujli', 'khujali', 'kharish', 'daane', 'dane', 'muhase', 'muhanse', 'daad', 'daag', 'phunsi', 'खुजली', 'दाने', 'मुंहासे', 'मुहांसे', 'दाद', 'दाग', 'फुंसी', 'चकत्ते'], to: { derm: 3.5 } },
  { id: 'hair_nails', en: 'hair or nail problems', hi: 'बाल या नाखून की समस्या', match: ['hair ~ fall*', 'hair ~ los*', 'hairfall', 'hairloss', 'bald*', 'dandruff', 'nail', 'nails', 'baal ~ jhad*', 'baal ~ jhar*', 'baal ~ gir*', 'bal ~ jhad*', 'rusi', 'बाल ~ झड़*', 'बाल ~ गिर*', 'रूसी', 'नाखून'], to: { derm: 3.5 } },
  { id: 'boil', en: 'a boil or abscess', hi: 'फोड़ा', match: ['boil', 'boils', 'abscess', 'phoda', 'phode', 'pus', 'फोड़ा', 'फोड़े', 'मवाद'], to: { derm: 2, surgery: 2 } },
  { id: 'std', en: 'a sexually transmitted infection', hi: 'यौन संक्रमण', match: ['std', 'sti', 'hiv', 'have aids', 'syphilis', 'gonorr*', 'herpes', 'genital ~ sore*', 'genital ~ wart*', 'एचआईवी'], to: { derm: 4, gp: 1.5 } },
  { id: 'face_swelling', en: 'swelling of the face or lips', hi: 'चेहरे या होंठ पर सूजन', match: ['face ~ @swell', 'lip* ~ @swell', '@eye ~ @swell', 'chehra ~ @swell', 'chehre ~ @swell', 'चेहरे ~ @swell'], to: { gp: 1.5, derm: 1.5 } },
  { id: 'allergy', en: 'an allergy', hi: 'एलर्जी', match: ['allerg*', 'एलर्जी', 'watery eyes', 'eyes ~ itchy'], to: { ent: 2, gp: 1.5, derm: 1 } },

  // Ear, nose and throat
  { id: 'ear', en: 'an ear problem', hi: 'कान की समस्या', match: ['@ear ~ @pain', 'earache*', '@ear ~ block*', '@ear ~ ring*', '@ear ~ wax', '@ear ~ discharg*', '@ear ~ pus', '@ear ~ infect*', '@ear ~ beh*', '@ear ~ बह*', '@ear ~ awaaz', 'hearing ~ @less', '@hard ~ hearing', 'cant hear', 'deaf*', 'tinnitus', 'sunai ~ kam', 'sunai ~ nahi', 'kam sunai', 'behra*', 'सुनाई ~ कम', 'सुनाई ~ नहीं', 'बहरा*'], to: { ent: 4.5 } },
  { id: 'throat', en: 'a sore throat', hi: 'गले में ख़राश', match: ['sore throat', '@throat ~ @pain', '@throat ~ scratch*', '@throat ~ itch*', '@throat ~ tickl*', '@throat ~ infect*', '@throat ~ @swell', 'tonsil*', '@throat ~ kharab', '@throat ~ khara*', '@throat ~ खराब', '@throat ~ खराश', 'खराश', 'टॉन्सिल'], to: { ent: 3, gp: 1.5 } },
  { id: 'nose', en: 'a nose or sinus problem', hi: 'नाक या साइनस की समस्या', match: ['sinus*', '@nose ~ block*', '@nose ~ stuff*', '@nose ~ bleed*', 'nosebleed*', '@nose ~ band', '@nose ~ @blood', 'naksir', 'साइनस', 'नकसीर', 'नाक ~ बंद', 'cant smell', 'cant ~ smell', 'lost ~ smell'], to: { ent: 2.5 } },
  { id: 'voice', en: 'a hoarse voice', hi: 'आवाज़ बैठना', match: ['hoarse*', 'lost voice', 'losing voice', 'voice ~ change*', 'awaaz ~ baith*', 'awaz ~ baith*', 'आवाज ~ बैठ*'], to: { ent: 3.5 } },

  // Eyes and teeth
  { id: 'eye', en: 'an eye problem', hi: 'आँख की समस्या', match: ['@eye ~ @pain', '@eye ~ red', '@eye ~ lal', '@eye ~ laal', '@eye ~ लाल', '@eye ~ itch*', '@eye ~ water*', '@eye ~ paani', '@eye ~ pani', '@eye ~ पानी', '@eye ~ discharg*', '@eye ~ infect*', '@eye ~ @burn', '@eye ~ something', 'conjunctivitis', 'eye flu', 'stye', 'squint'], to: { eye: 4 } },
  { id: 'itchy_eyes', en: 'itchy or watery eyes', hi: 'आँखों में खुजली या पानी', match: ['@eye ~ itch*', '@eye ~ khujli', '@eye ~ खुजली', 'watery eyes'], to: { eye: 2 }, replaces: ['rash'] },
  { id: 'vision', en: 'blurred or weak eyesight', hi: 'धुंधला दिखना', match: ['vision', 'eyesight', 'blur*', 'cant see', '@hard seeing', 'double vision', 'dhundhla*', 'dhundla*', 'dikhai ~ kam', 'dikhai ~ nahi', 'kam dikh*', 'nazar ~ kam*', 'najar ~ kam*', 'chashma', 'spectacles', 'my glasses', 'धुंधला*', 'दिखाई ~ कम', 'दिखाई ~ नहीं', 'कम दिख*', 'नजर ~ कम*', 'चश्मा'], to: { eye: 3 } },
  { id: 'cataract', en: 'cataract or glaucoma', hi: 'मोतियाबिंद', match: ['cataract', 'glaucoma', 'motiyabind', 'motiabind', 'motia', 'kala motia', 'मोतियाबिंद', 'काला मोतिया'], to: { eye: 6 } },
  { id: 'tooth', en: 'a tooth or gum problem', hi: 'दाँत या मसूड़े की समस्या', match: ['@tooth ~ @pain', 'toothache*', '@tooth ~ @blood', '@tooth ~ @swell', '@tooth ~ loose', '@tooth ~ broke*', '@tooth ~ hil*', '@tooth ~ keed*', '@tooth ~ कीड़*', '@tooth ~ हिल*', 'cavity', 'cavities', 'root canal', 'wisdom tooth', 'braces', 'bad breath', 'दांत', 'daant'], to: { dental: 5 } },
  { id: 'mouth_ulcer', en: 'mouth ulcers', hi: 'मुँह के छाले', match: ['mouth ulcer*', 'mouth sore*', 'ulcer* ~ mouth', 'chhale', 'chale muh', 'muh ~ chhal*', 'छाले', 'मुंह ~ छाल*'], to: { dental: 2.5, gp: 1.5, ent: 1 } },

  // Urine, kidneys and sexual health
  { id: 'burning_urine', en: 'burning when passing urine', hi: 'पेशाब में जलन', match: ['@urine ~ @burn', '@urine ~ @pain', 'uti', 'urine infection', 'urinary infection'], to: { uro: 3, gp: 2 } },
  { id: 'urine_change', en: 'a change in the urine', hi: 'पेशाब में बदलाव', match: ['@urine ~ smell*', '@urine ~ cloudy', '@urine ~ foam*', '@urine ~ dark', '@urine ~ red', '@urine ~ colo*', '@urine ~ problem*', 'पेशाब ~ रंग'], to: { uro: 2, gp: 1 } },
  { id: 'blood_urine', en: 'blood in the urine', hi: 'पेशाब में खून', match: ['@urine ~ @blood'], to: { uro: 4, nephro: 1 } },
  { id: 'frequent_urine', en: 'passing urine often', hi: 'बार-बार पेशाब', match: ['@urine ~ frequent*', '@urine ~ often', '@urine ~ again', '@urine ~ lot', '@urine ~ constantly', 'bathroom ~ lot', 'bathroom ~ all time', 'bathroom ~ often', 'bathroom ~ frequent*', 'toilet ~ again', 'baar baar ~ @urine', 'bar bar ~ @urine', 'बार बार ~ @urine'], to: { uro: 2, endo: 1.5, gp: 1 } },
  { id: 'urine_flow', en: 'trouble passing urine or prostate', hi: 'पेशाब रुकना या प्रोस्टेट', match: ['prostate', 'prostrate', '@urine ~ slow', '@urine ~ drip*', '@urine ~ leak*', '@urine ~ ruk*', '@urine ~ रुक*', 'cant @urine', 'cannot @urine', 'hold ~ @urine', 'control ~ @urine', '@urine ~ urge*', 'प्रोस्टेट'], to: { uro: 4.5 } },
  { id: 'stone', en: 'kidney stone', hi: 'पथरी', match: ['kidney stone*', 'stone*', 'pathri', 'patthri', 'पथरी'], to: { uro: 5 }, replaces: ['kidney'] },
  { id: 'kidney', en: 'a kidney problem', hi: 'किडनी की समस्या', match: ['kidney*', 'dialysis', 'creatinine', 'gurda', 'gurde', 'किडनी', 'गुर्दा', 'गुर्दे', 'डायलिसिस'], to: { nephro: 5 } },
  { id: 'male_sexual', en: 'a men’s sexual health problem', hi: 'पुरुष यौन स्वास्थ्य', match: ['erect*', 'premature ejac*', 'ejaculat*', 'sperm*', 'semen', 'penis', 'testic*', 'testis', 'shighrapatan', 'napunsak*', 'mardana kamzori', 'andkosh', 'sexual* ~ weak*', 'sexual* ~ problem*', 'शीघ्रपतन', 'नपुंसक*', 'अंडकोष', 'लिंग'], to: { uro: 5 } },

  // Women’s health
  { id: 'periods', en: 'a period problem', hi: 'माहवारी की समस्या', match: ['periods', 'period ~ @pain', 'period ~ late', 'period ~ miss*', 'period ~ irregular', 'period ~ heavy', 'missed period', 'menstru*', 'pcod', 'pcos', 'menopaus*', 'mahwari', 'mahavari', 'masik dharm', 'माहवारी', 'मासिक धर्म', 'पीरियड*', 'पीरियड्स'], to: { gynae: 6 }, replaces: ['stomach_pain'] },
  { id: 'gynae_other', en: 'a women’s health problem', hi: 'महिला स्वास्थ्य समस्या', match: ['vagina*', 'white discharge', 'vaginal discharge', 'leucorr*', 'leukorr*', 'uterus', 'ovar*', 'fibroid*', 'safed pani', 'bachchedani', 'bacchedani', 'सफेद पानी', 'बच्चेदानी', 'योनि'], to: { gynae: 6 } },
  { id: 'pregnancy', en: 'pregnancy', hi: 'गर्भावस्था', match: ['@pregnant', 'pregnancy test', 'antenatal', 'abortion', 'miscarriage', 'garbhpat', 'गर्भपात'], to: { gynae: 6 } },
  { id: 'fertility', en: 'trouble having a baby', hi: 'संतान न होना', match: ['infertil*', 'conceiv*', 'trying ~ baby', 'ivf', 'banjhpan', 'baccha nahi ho', 'bachcha nahi ho', 'बांझ*', 'बच्चा नहीं हो', 'संतान नहीं'], to: { gynae: 6, uro: 1.5 } },
  { id: 'breast', en: 'a breast lump or pain', hi: 'स्तन में गाँठ या दर्द', match: ['breast ~ lump*', 'breast ~ @pain', 'breast ~ gaanth', 'breast ~ discharge', 'stan ~ gaanth', 'स्तन ~ गांठ', 'स्तन ~ @pain'], to: { gynae: 4, surgery: 3 }, replaces: ['lump'] },

  // Hormones, lumps and cancer
  { id: 'diabetes', en: 'diabetes or blood sugar', hi: 'शुगर या मधुमेह', match: ['diabet*', 'blood sugar', 'sugar ~ high', 'sugar ~ level*', 'sugar ~ badh*', 'sugar ~ patient', 'sugar ki', 'sugar hai', 'insulin', 'madhumeh', 'शुगर', 'मधुमेह', 'डायबिट*'], to: { endo: 5, gp: 1.5 } },
  { id: 'thirst', en: 'being very thirsty', hi: 'बहुत प्यास लगना', match: ['thirst*', 'pyaas', 'pyas', 'प्यास'], to: { endo: 3 } },
  { id: 'slow_healing', en: 'wounds that heal slowly', hi: 'घाव का देर से भरना', match: ['wound* ~ heal*', 'cut* ~ heal*', 'slow* heal*', 'heal* slow*', 'not heal*', 'dont heal*', 'doesnt ~ heal*', 'long ~ heal*',  'ghaav ~ nahi', 'ghav ~ nahi', 'घाव ~ नहीं'], to: { endo: 3.5, surgery: 1 } },
  { id: 'thyroid', en: 'thyroid', hi: 'थायराइड', match: ['thyroid', 'goitre', 'goiter', 'thairaid', 'थायराइड', 'थायरॉइड', 'घेंघा'], to: { endo: 5 } },
  { id: 'weight_gain', en: 'weight gain', hi: 'वज़न बढ़ना', match: ['weight gain', 'gain* weight', 'gain* ~ weight', 'obes*', 'overweight', 'motapa', 'vajan badh*', 'wajan badh*', 'मोटापा', 'वजन बढ़*'], to: { endo: 2.5, gp: 1.5 } },
  { id: 'lump', en: 'a lump', hi: 'गाँठ', match: ['lump', 'lumps', 'gaanth', 'ganth', 'gath', 'cyst', 'lipoma', 'गांठ', 'रसौली'], to: { surgery: 3, onco: 1 } },
  { id: 'cancer', en: 'cancer', hi: 'कैंसर', match: ['cancer*', 'tumor*', 'tumour*', 'chemo*', 'leukemia', 'leukaemia', 'lymphoma', 'कैंसर', 'ट्यूमर'], to: { onco: 7 }, replaces: ['lump'] },
];

export type Urgency = 'emergency' | 'today';
export interface RedFlag {
  id: string;
  level: Urgency;
  /** Every group needs at least one phrase present. */
  all: string[][];
  en: string;
  hi: string;
  /** Extra number to show besides the ambulance. */
  line?: 'mind' | 'poison';
  /** Lists the doctor worth seeing once the emergency is dealt with. */
  to?: SpecialtyId;
}

const CHEST = ['@chest ~ @pain', '@chest ~ pressure', '@chest ~ tight*', '@chest ~ heav*', '@chest ~ bhari*', '@chest ~ भारी*'];
const BREATHLESS = ['breathless*', '@hard @breath', '@hard ~ @breath', 'short* breath', 'catch breath', '@breath ~ phool*', '@breath ~ फूल*', '@breath nahi aa*', '@breath नहीं आ*'];

export const RED_FLAGS: RedFlag[] = [
  { id: 'heart_attack', level: 'emergency', to: 'cardio', all: [['heart attack', 'dil ka daura', 'दिल का दौरा', 'हार्ट अटैक']], en: 'This may be a heart attack.', hi: 'यह दिल का दौरा हो सकता है।' },
  { id: 'chest_danger', level: 'emergency', to: 'cardio', all: [CHEST, ['sweat*', 'paseena', 'pasina', 'पसीना', 'पसीने', 'left arm', 'jaw', 'baaye haath', 'baye haath', 'बाएं हाथ', 'jabde', 'जबड़े', 'faint*', 'pass out', ...BREATHLESS]], en: 'Chest pain with these signs can be a heart attack.', hi: 'सीने में दर्द के साथ ये लक्षण दिल का दौरा हो सकते हैं।' },
  { id: 'stroke', level: 'emergency', to: 'neuro', all: [['stroke', 'face ~ droop*', 'face ~ one side', 'slur*', 'speech ~ sudden*', 'cant speak', 'one side ~ weak*', 'one side ~ numb*', 'one side ~ paraly*', 'half body ~ numb', 'half body ~ weak*', 'sudden* paralys*', 'lakwa', 'laqwa', 'lakva', 'muh ~ tedha', 'munh ~ tedha', 'लकवा', 'मुंह ~ टेढ़ा', 'आवाज ~ लड़खड़ा*']], en: 'These can be signs of a stroke. Every minute matters.', hi: 'ये स्ट्रोक (लकवे) के लक्षण हो सकते हैं। हर मिनट क़ीमती है।' },
  { id: 'breathing', level: 'emergency', to: 'pulmo', all: [['cant breathe', 'cannot breathe', 'unable breathe', 'not able breathe', 'gasping', 'blue lips', 'lips ~ blue', 'choking', '@bad ~ breathless*', '@breath nahi aa*', 'saans ruk*', '@breath नहीं आ*', 'सांस रुक*']], en: 'Not being able to breathe needs help right now.', hi: 'साँस न आना तुरंत मदद की ज़रूरत है।' },
  { id: 'unconscious', level: 'emergency', all: [['unconscious*', 'not waking', 'wont wake', 'unresponsive', 'collapsed', 'behosh*', 'बेहोश*']], en: 'Someone unconscious needs an ambulance now.', hi: 'बेहोश व्यक्ति को तुरंत एम्बुलेंस चाहिए।' },
  { id: 'fit', level: 'emergency', to: 'neuro', all: [['having seizure', 'having fit*', 'first seizure', 'first fit', 'convulsion*', 'seizure ~ stop*', 'daura pad*', 'daura aa*', 'दौरा पड़*', 'दौरे पड़*']], en: 'A fit that is happening now, or a first fit, is an emergency.', hi: 'दौरा पड़ना आपात स्थिति है।' },
  { id: 'bleeding', level: 'emergency', all: [['vomit* ~ @blood', 'cough* up blood', 'coughing blood', 'heavy bleeding', 'bleed* ~ stop', 'bleed* ~ lot', 'khoon ki ulti', 'khoon ~ ruk nahi', 'khoon ~ band nahi', 'खून की उल्टी', 'खून ~ रुक नहीं', 'खून ~ बंद नहीं', 'black tarry']], en: 'This kind of bleeding needs a hospital now.', hi: 'ऐसे खून बहने पर तुरंत अस्पताल जाएँ।' },
  { id: 'self_harm', level: 'emergency', line: 'mind', to: 'psych', all: [['suicid*', 'kill myself', 'killing myself', 'end my life', 'ending my life', 'want to die', 'wish dead', 'dont want live', 'hurt myself', 'harm myself', 'khudkushi', 'aatmahatya', 'atmahatya', 'marna chaht*', 'mar jana chaht*', 'jeena nahi', 'jina nahi', 'आत्महत्या', 'खुदकुशी', 'मरना चाह*', 'जीना नहीं', 'जान दे']], en: 'You do not have to face this alone. Please talk to someone now.', hi: 'आप अकेले नहीं हैं। कृपया अभी किसी से बात करें।' },
  { id: 'poison', level: 'emergency', line: 'poison', all: [['poison', 'poisoned', 'drank acid', 'swallowed ~ poison', 'overdose*', 'zeher', 'zehar', 'jahar', 'zahar', 'phenyl', 'pesticide', 'जहर', 'कीटनाशक']], en: 'Poisoning needs help now. Do not make the person vomit.', hi: 'ज़हर के लिए तुरंत मदद लें। उल्टी न कराएँ।' },
  { id: 'snake', level: 'emergency', line: 'poison', all: [['snake*', 'scorpion*', 'saanp', 'samp', 'bichhu', 'bichchhu', 'सांप', 'बिच्छू']], en: 'Keep still and get to a hospital with antivenom. Do not cut or tie the bite.', hi: 'हिलें नहीं और ऐसे अस्पताल जाएँ जहाँ एंटीवेनम हो। घाव को न काटें, न बाँधें।' },
  { id: 'head_injury', level: 'emergency', to: 'neuro', all: [['@head ~ injur*', '@head ~ chot', 'sir chot', '@head ~ चोट', 'hit ~ head', 'fell ~ head']], en: 'A head injury should be checked in a hospital, even if it looks small.', hi: 'सिर की चोट छोटी लगे तब भी अस्पताल में दिखाएँ।' },
  { id: 'allergic', level: 'emergency', to: 'gp', all: [['@swell ~ tongue', '@swell ~ lip*', '@swell ~ face', '@swell ~ throat', '@swell ~ @throat'], BREATHLESS], en: 'Swelling with trouble breathing can be a severe allergic reaction.', hi: 'सूजन के साथ साँस में तकलीफ़ गंभीर एलर्जी हो सकती है।' },
  { id: 'meningitis', level: 'emergency', all: [['@fever'], ['stiff neck', 'neck ~ stiff*', 'gardan ~ akad*', 'गर्दन ~ अकड़*'], ['headache*', '@head ~ @pain', 'vomit*', 'confus*', 'drows*', 'light', 'सिरदर्द', 'sirdard', 'ulti', 'उल्टी']], en: 'Fever with a stiff neck and these signs can be meningitis.', hi: 'बुखार के साथ गर्दन की अकड़न दिमागी बुखार हो सकता है।' },
  { id: 'pregnancy_danger', level: 'emergency', to: 'gynae', all: [['@pregnant', 'labour', 'labor'], ['bleed*', '@blood', '@bad ~ @pain', 'water broke', 'water broken', 'labour pain*', 'labor pain*', 'fits', 'blurred vision', 'baby ~ not moving', 'prasav']], en: 'These signs in pregnancy need a hospital now.', hi: 'गर्भावस्था में ये लक्षण हों तो तुरंत अस्पताल जाएँ।' },
  { id: 'sudden_blind', level: 'emergency', to: 'eye', all: [['sudden* ~ vision', 'sudden* ~ blind*', 'sudden* ~ cant see', 'sudden* ~ cannot see', 'sudden* ~ stopped seeing', 'achanak ~ dikhai', 'अचानक ~ दिखाई']], en: 'Sudden loss of sight needs an eye doctor within hours.', hi: 'अचानक दिखना बंद होना आपात स्थिति है।' },
  { id: 'burn', level: 'emergency', all: [['burnt ~ @limb', 'burnt ~ face', 'burned ~ @limb', 'burned ~ hot', 'burnt ~ hot', 'electric shock', 'electrocut*', 'fire burn*', 'jal gaya', 'jal gayi', 'jal gya', 'current lag*', 'जल गया', 'जल गई', 'करंट लग*']], en: 'Cool the burn under running water and get to a hospital.', hi: 'जले हिस्से को बहते पानी में ठंडा करें और अस्पताल जाएँ।' },
  { id: 'accident', level: 'emergency', all: [['accident', 'road accident', 'hadsa', 'एक्सीडेंट', 'दुर्घटना', 'हादसा']], en: 'After an accident, call an ambulance and do not move the injured person unless they are in danger.', hi: 'दुर्घटना में एम्बुलेंस बुलाएँ और घायल को बेवजह न हिलाएँ।' },
  { id: 'chest_pain', level: 'today', to: 'cardio', all: [CHEST], en: 'If the chest pain started in the last few hours, feels like pressure, or comes with sweating or breathlessness, call 112 instead of waiting.', hi: 'अगर सीने का दर्द कुछ घंटों से है, दबाव जैसा है, या पसीना या साँस की तकलीफ़ है, तो इंतज़ार न करें, 112 पर कॉल करें।' },
  { id: 'breathless', level: 'today', all: [BREATHLESS], en: 'See a doctor today. If you cannot finish a sentence without stopping for breath, call 112.', hi: 'आज ही डॉक्टर को दिखाएँ। अगर बोलते-बोलते साँस टूट रही हो तो 112 पर कॉल करें।' },
  { id: 'animal_bite', level: 'today', all: [['dog ~ bit*', 'dog bite', 'monkey ~ bit*', 'cat ~ bit*', 'bit ~ dog', 'rabies', 'kutte ~ kaat*', 'kutta ~ kaat*', 'kutte ~ kat*', 'bandar ~ kaat*', 'कुत्ते ~ काट*', 'बंदर ~ काट*', 'रेबीज']], en: 'Wash the bite with soap and running water for 15 minutes, then get a rabies vaccine today. Rabies cannot be treated once signs start.', hi: 'घाव को 15 मिनट साबुन और बहते पानी से धोएँ और आज ही रेबीज़ का टीका लगवाएँ। लक्षण आने के बाद रेबीज़ का इलाज नहीं है।' },
  { id: 'dengue_warning', level: 'today', all: [['@fever', 'dengue', 'डेंगू'], ['platelet*', 'gums ~ bleed*', 'nose ~ bleed*', '@bad stomach pain', '@bad ~ pet dard', 'प्लेटलेट*']], en: 'Bleeding or severe stomach pain with fever can be severe dengue. Go to a hospital today.', hi: 'बुखार के साथ खून आना या पेट में तेज़ दर्द गंभीर डेंगू हो सकता है। आज ही अस्पताल जाएँ।' },
  { id: 'severe_belly', level: 'today', to: 'surgery', all: [['@bad ~ stomach pain', '@bad ~ abdominal pain', '@bad stomach pain', 'pet @bad dard', 'पेट @bad दर्द', 'pet mein bahut tez dard', 'पेट में बहुत तेज दर्द', 'पेट में असहनीय दर्द']], en: 'Severe stomach pain that does not ease can need surgery. Go to a hospital today.', hi: 'पेट का तेज़ दर्द जो कम न हो, उसमें ऑपरेशन की ज़रूरत हो सकती है। आज ही अस्पताल जाएँ।' },
  { id: 'fainting', level: 'today', all: [['fainted', 'fainting', 'blacked out', 'blackout']], en: 'Fainting should be checked by a doctor today.', hi: 'बेहोशी आने पर आज ही डॉक्टर को दिखाएँ।' },
  { id: 'testicle', level: 'today', to: 'uro', all: [['@bad ~ testic*', 'testic* ~ @swell', 'andkosh ~ @pain', 'अंडकोष ~ @pain']], en: 'Sudden pain in a testicle can need treatment within hours.', hi: 'अंडकोष में अचानक दर्द का इलाज कुछ घंटों में ज़रूरी हो सकता है।' },
];
