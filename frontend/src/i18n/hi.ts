// Every Hindi sentence the app speaks or shows, in one place.
// en.ts has the same keys in English. To add a language: copy en.ts and translate.

export const hi = {
  months: [
    "जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून",
    "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर",
  ],
  fullStop: "।",
  rupees: "रुपये",

  // Read-back of answers
  readback: {
    date: "तारीख़",
    accountNumber: "खाता नंबर",
    mobile: "मोबाइल नंबर",
    pan: "पैन",
    digitsTotal: (n: number) => `कुल ${n} अंक।`,
    notesOf: (value: number, count: number) => `${value} के ${count} नोट`,
    notesTotal: (total: string) => `कुल ${total} रुपये`,
  },

  // Flow
  welcome: "नमस्ते! मैं आपके साथ यह फॉर्म एक-एक बॉक्स करके भरूँगी। ",
  allDone: "बहुत बढ़िया! सारी जानकारी तैयार है। अब स्क्रीन पर देखकर हर बॉक्स में लिखिए।",
  todayIs: (date: string) => `आज की तारीख़ है ${date}। क्या यही लिखें?`,
  write: "लिखना है",
  sayYesToContinue: "आगे बढ़ने के लिए 'हाँ' बोलिए।",
  whenReadySayYes: "ठीक है। जब तैयार हों, तो 'हाँ' बोलिए।",
  isThisRight: "क्या यह सही है?",
  nowSpeak: "अब बोलिए।",
  sayAgain: "फिर से बोलिए।",
  okSayAgain: "ठीक है, फिर से बोलिए।",
  orType: "आप चाहें तो नीचे टाइप भी कर सकते हैं।",
  pleaseSayYesNo: "कृपया 'हाँ' या 'नहीं' बोलिए।",
  sayTheDate: "तारीख़ बोलिए, जैसे 29 नवंबर।",
  firstQuestion: "यह पहला सवाल है।",
  skipped: "ठीक है, इसे छोड़ देते हैं। ",
  startOver: "ठीक है, शुरू से बोलिए।",
  heardNothing: "मुझे कुछ सुनाई नहीं दिया। माइक का बटन दबाकर बोलिए।",
  spelling: "स्पेलिंग",

  // Sensitive fields the user writes themselves (account no., mobile, PAN)
  sayDoneWhenWritten: "लिख लें तो 'हो गया' बोलिए।",
  takeYourTime: "ठीक है, आराम से लिखिए। लिख लें तो 'हो गया' बोलिए।",
  checkAgain: "ठीक है, एक बार फिर ध्यान से मिलाइए। गलती हो तो काटकर साफ़-साफ़ दोबारा लिखिए। सब सही हो तो 'हाँ' बोलिए।",
  dontTellMe:
    "रुकिए! यह आपकी निजी जानकारी है, इसे मुझे या किसी को भी बोलकर मत बताइए। मैंने इसे सेव नहीं किया है। सीधे फॉर्म पर लिखिए, और लिख लें तो 'हो गया' बोलिए।",
  selfFillDone: "बढ़िया! ",

  // Account number safety check
  askAgainForSafety: (label: string) =>
    `सुरक्षा के लिए, ${label} एक बार और बोलिए। मैं दोनों को मिलाकर देखूँगी।`,
  bothMatch: "दोनों बार एक जैसा नंबर मिला। बढ़िया! ",
  bothDiffer: (a: string, b: string) =>
    `दोनों बार अलग नंबर मिले। पहली बार: ${a}। दूसरी बार: ${b}। चलिए फिर से शुरू करते हैं।`,

  // Errors
  notUnderstood: "मुझे समझ नहीं आया।",
  noDigits: "मुझे कोई अंक सुनाई नहीं दिया।",
  dateNotUnderstood: "मुझे तारीख़ समझ नहीं आई।",
  nameNotUnderstood: "मुझे नाम समझ नहीं आया।",
  partialDigits: (n: number, digits: string) =>
    `अभी तक ${n} अंक मिले: ${digits}। बाकी अंक बोलिए। गलती हो तो 'नहीं' बोलिए।`,

  // Cash notes
  notesNotUnderstood: "मुझे नोट समझ नहीं आए। ऐसे बोलिए: पाँच सौ के चार नोट और सौ के पाँच नोट।",
  notesPartlyUnderstood: (bits: string) => `यह हिस्सा समझ नहीं आया: ${bits}।`,
  notesMatch: "रक़म से मेल खाता है",
  // RBI: ₹2000 notes remain legal tender, but since 7 Oct 2023 they are deposited or exchanged
  // only at RBI Issue Offices (or sent by India Post), not at bank branches. Re-check if RBI changes this.
  withdrawnNotes:
    "₹2000 के नोट अब भी वैध हैं, पर RBI ने इन्हें चलन से वापस ले लिया है। अक्टूबर 2023 से ये बैंक शाखा में जमा नहीं होते; इन्हें RBI के दफ़्तर में या डाक से जमा किया जाता है। इस पर्ची पर 2000 वाली लाइन खाली छोड़ें, और बाकी नोट फिर से बताइए।",
  notesMismatch: (notes: string, total: string, amount: string, diff: string) =>
    `आपने बताया: ${notes}। इनका जोड़ ${total} रुपये होता है, पर रक़म ${amount} रुपये लिखी है। ${diff} रुपये का फ़र्क है। नोट फिर से गिनकर बोलिए।`,

  // Microphone / speaker problems
  mic: {
    couldNotStart: "माइक शुरू नहीं हो सका। माइक का बटन फिर से दबाइए, या नीचे टाइप कीजिए।",
    busy: "माइक कोई और ऐप इस्तेमाल कर रहा है। उसे बंद करके फिर से दबाइए।",
    network: "इंटरनेट की समस्या है। आवाज़ पहचानने के लिए इंटरनेट चाहिए। आप टाइप कर सकते हैं।",
    blocked: "माइक की अनुमति नहीं मिली। ब्राउज़र में ऊपर ताले (🔒) के निशान पर दबाकर माइक चालू करें, या नीचे टाइप करें।",
    noVoice:
      "आपके फ़ोन में हिंदी आवाज़ नहीं मिली। सेटिंग्स में 'टेक्स्ट-टू-स्पीच' में हिंदी जोड़ें। तब तक स्क्रीन पर लिखा पढ़ें।",
  },

  // UI labels
  ui: {
    appName: "NivaForms",
    appSubtitle: "फॉर्म भरने का साथी",
    tagline: "फॉर्म समझिए, अपनी भाषा में। लिखिए, बिना किसी की मदद के।",
    trySample: "बैंक जमा पर्ची से शुरू करें",
    trySampleSub: "नमूना पर्ची: Cash Deposit Slip",
    uploadForm: "अपने फॉर्म की फोटो लें",
    uploadSoon: "जल्द आ रहा है",
    uploadSoonDetail: "बैंक, स्कूल, अस्पताल के किसी भी फॉर्म के लिए",
    language: "आपकी भाषा",
    formLanguage: "फॉर्म की भाषा",
    privacy:
      "NivaForms आपकी जानकारी सेव नहीं करता, पेज बंद करते ही सब मिट जाता है। आवाज़ को टेक्स्ट में बदलने के लिए ब्राउज़र उसे Google की सेवा को भेजता है।",
    browserWarning: "आवाज़ वाला फ़ीचर Chrome या Edge में चलता है। यहाँ आप टाइप करके इस्तेमाल कर सकते हैं।",
    start: "शुरू करें",
    yes: "हाँ, सही है",
    no: "नहीं",
    repeat: "दोबारा",
    explain: "समझाओ",
    back: "पीछे",
    skip: "छोड़ें",
    next: "आगे",
    type: "टाइप करें",
    send: "भेजें",
    typePlaceholder: "यहाँ जवाब लिखिए…",
    listening: "सुन रही हूँ…",
    tapToSpeak: "बोलने के लिए दबाएँ",
    speaking: "बोल रही हूँ…",
    whatToWrite: "यह लिखना है",
    whereToWrite: "पर्ची पर पीला बॉक्स देखें",
    alsoWriteHere: "यही रसीद वाले हिस्से में भी लिखें",
    reviewTitle: "पर्ची पर क्या लिखना है",
    reviewSub: "हर बॉक्स में नीचे लिखा हुआ, वैसा ही उतारिए।",
    edit: "बदलें",
    seeOnSlip: "पर्ची पर देखें",
    selfFill: "🔒 आप खुद भरें",
    selfFilledDone: "✓ आपने लिख दिया",
    selfFillPending: "अभी बाकी है",
    findItIn: "कहाँ मिलेगा",
    writtenIt: "लिख लिया",
    checkedIt: "हाँ, मिला लिया",
    privateField: "यह आपकी निजी जानकारी है। इसे बोलकर न बताएँ, न मुझे, न किसी अजनबी को। देखकर सीधे फॉर्म पर लिखिए।",
    leaveBlank: "खाली छोड़ें",
    signHere: "यहाँ हस्ताक्षर करें",
    notFilled: "नहीं भरा",
    newForm: "नया फॉर्म",
    seeAll: "पूरी पर्ची देखें",
    home: "होम",
    mute: "आवाज़ बंद",
    unmute: "आवाज़ चालू",
    total: "कुल",
    amountShouldBe: "रक़म",
    checkNotes: "जाँचें",
    step: (n: number, total: number) => `${n} / ${total}`,
    comingSoonShort: "जल्द",
    replay: "फिर से सुनें",
    secondCheck: "🔒 दूसरी बार जाँच रहे हैं…",
    digitsSoFar: (n: number) => `अभी तक ${n} अंक`,
    notesDiff: (diff: string) => `(फ़र्क ₹${diff})`,
    notesReviewMismatch: (total: string, amount: string) =>
      `⚠ नोटों का जोड़ ₹${total} है, पर रक़म ₹${amount} है। नोट दोबारा भरें।`,
    decrease: (v: number) => `₹${v} कम करें`,
    increase: (v: number) => `₹${v} ज़्यादा करें`,
    zoomBadge: "🔍 बड़ा देखें",
    openZoom: "पर्ची बड़ी करके देखें",
    zoomHint: "दो उँगलियों से ज़ूम करें · फ़ोन घुमाकर और बड़ा देखें",
    close: "बंद करें",
    zoomIn: "बड़ा करें",
    zoomOut: "छोटा करें",
    wholeSlip: "पूरी पर्ची",
    onSlip: "पर्ची पर लिखा है",
    speakNow: "🎤 अब बोलिए…",
    listenFirst: "🔊 पहले ध्यान से सुनिए…",
    more: "और",
  },
};

export type Strings = typeof hi;
