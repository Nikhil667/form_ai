// The built-in bank deposit slip: a real public-sector bank pay-in-slip, with the bank's
// name and logo blurred. Works fully offline and without any API key.
//
// Box positions are in pixels of deposit-slip.jpg (990 × 401), measured by hand.
// Uploaded forms (AI mode) get their boxes automatically instead.

import type { Box, FormDef } from "../../types";
import { PAN_REQUIRED_FROM } from "../../parsing/validators";
import slipImage from "./deposit-slip.jpg";

const W = 990;
const H = 401;
const px = (x: number, y: number, w: number, h: number): Box => ({
  x: x / W,
  y: y / H,
  w: w / W,
  h: h / H,
});

// Denomination table rows on the main slip: [note, top y, bottom y]
const ROWS: Array<[number, number, number]> = [
  [500, 212, 227],
  [200, 227, 243],
  [100, 243, 258],
  [50, 258, 274],
  [20, 274, 289],
  [10, 289, 305],
  [5, 305, 320],
];

export const sampleSlip: FormDef = {
  id: "deposit-slip",
  titleEn: "Pay-in-slip (Cash / Cheque deposit)",
  titleHi: "बैंक में पैसे जमा करने की पर्ची",
  image: slipImage,
  aspect: H / W,
  fields: [
    {
      id: "date",
      type: "date",
      labelEn: "तारीख/Date",
      labelHi: "तारीख़",
      questionHi:
        "पहला बॉक्स तारीख़ का है। इसमें आठ खाने हैं: पहले दो में दिन, फिर दो में महीना, फिर चार में साल। हर खाने में एक अंक, बीच में तिरछी लकीर नहीं।",
      explainHi:
        "जिस दिन आप पैसे जमा कर रहे हैं, उस दिन की तारीख़ लिखी जाती है। आठ खाने हैं, हर खाने में एक अंक: दो दिन के, दो महीने के, चार साल के। स्क्रीन पर दिखाए खानों जैसा ही लिखिए।",
      cellGroups: [
        { size: 2, labelHi: "दिन" },
        { size: 2, labelHi: "महीना" },
        { size: 4, labelHi: "साल" },
      ],
      box: px(823, 97, 147, 16),
      copyBoxes: [px(266, 71, 99, 18)],
    },
    {
      id: "accountType",
      type: "info",
      labelEn: "CD/HSS/RDS/OD/CC/D.LOAN/T.LOAN",
      labelHi: "खाते का प्रकार",
      questionHi:
        "इस लाइन में खातों के प्रकार लिखे हैं, जैसे चालू, बचत, लोन। आपका खाता जिस प्रकार का है, उस पर गोला लगाइए। ज़्यादातर लोगों का बचत खाता होता है।",
      explainHi:
        "आपका खाता किस प्रकार का है, यह आपकी पासबुक के पहले पन्ने पर लिखा होता है। पक्का न हो तो काउंटर पर पूछ लीजिए, इसमें कोई निजी जानकारी नहीं है।",
      box: px(762, 133, 208, 24),
      copyBoxes: [px(147, 94, 218, 30)],
    },
    // Sensitive: the app explains where to find it; the user writes it. Never spoken or stored.
    {
      id: "accountNumber",
      type: "selfFill",
      critical: true,
      labelEn: "CREDIT ACCOUNT NO.",
      labelHi: "खाता नंबर",
      findHi: "पासबुक का पहला पन्ना, या चेकबुक",
      questionHi:
        "अब खाता नंबर। यह आपकी निजी जानकारी है, इसे मुझे बताने की ज़रूरत नहीं। यह आपकी पासबुक के पहले पन्ने पर या चेकबुक पर लिखा होता है। उसे देखकर पीले बॉक्स में हर खाने में एक अंक लिखिए, और बाईं तरफ़ रसीद वाले हिस्से में भी।",
      checkHi:
        "अब पासबुक से एक-एक अंक मिलाकर देखिए। एक भी अंक गलत हुआ तो पैसे किसी और के खाते में जा सकते हैं। सब अंक सही हैं?",
      explainHi:
        "क्रेडिट अकाउंट नंबर यानी जिस खाते में पैसे जमा होंगे, उसका नंबर। यह निजी जानकारी है, इसलिए इसे किसी को बोलकर बताने की ज़रूरत नहीं, न मुझे, न किसी अजनबी को। पासबुक देखकर खुद लिखिए।",
      box: px(762, 157, 208, 16),
      copyBoxes: [px(148, 124, 217, 17)],
    },
    {
      id: "name",
      type: "name",
      listenLang: "en-IN",
      critical: true,
      labelEn: "PAID INTO THE CREDIT OF (Mr./Mrs./M/s.)",
      labelHi: "खाताधारक का नाम",
      questionHi: "जिसके खाते में पैसे जमा करने हैं, उसका पूरा नाम बोलिए। सिर्फ़ नाम।",
      explainHi:
        "पेड इनटू द क्रेडिट ऑफ़ का मतलब है: किसके खाते में पैसे जा रहे हैं। नाम बिल्कुल वैसा ही लिखें जैसा पासबुक में लिखा है, अंग्रेज़ी के बड़े अक्षरों में।",
      exampleHi: "जैसे: राहुल कुमार।",
      box: px(610, 147, 148, 15),
      copyBoxes: [px(125, 152, 237, 20)],
    },
    {
      id: "branch",
      type: "branch",
      listenLang: "en-IN",
      optional: true,
      labelEn: "Account With ______ Branch",
      labelHi: "खाता किस शाखा में है",
      questionHi: "आपका खाता किस शाखा में है? सिर्फ़ शाखा का नाम बोलिए।",
      explainHi:
        "शाखा यानी बैंक का वह ऑफ़िस जहाँ आपका खाता खुला है। यह पासबुक के पहले पन्ने पर लिखा होता है। अगर आप उसी शाखा में हैं, तो भी नाम लिख दीजिए।",
      exampleHi: "जैसे: अंधेरी ईस्ट, या कनॉट प्लेस।",
      box: px(464, 113, 104, 15),
    },
    {
      id: "amount",
      type: "amount",
      listenLang: "hi-IN",
      critical: true,
      labelEn: "कुल रु./Total ₹",
      labelHi: "कुल रक़म",
      questionHi: "कितने रुपये जमा करने हैं?",
      explainHi:
        "इस पर्ची में रक़म अलग से नहीं, नोटों वाली टेबल के सबसे नीचे 'कुल' वाले बॉक्स में अंकों में लिखी जाती है। बाईं तरफ़ रसीद वाले हिस्से में भी लिखनी है।",
      exampleHi: "जैसे: दो हज़ार पाँच सौ, या ढाई हज़ार।",
      box: px(878, 338, 74, 19),
      copyBoxes: [px(248, 194, 84, 15), px(248, 257, 84, 17)],
    },
    {
      id: "denominations",
      type: "denominations",
      listenLang: "hi-IN",
      labelEn: "DENOMIN × PIECES",
      labelHi: "नोटों का हिसाब",
      questionHi: "आप कौन-कौन से नोट जमा कर रहे हैं? ऐसे बोलिए: पाँच सौ के चार नोट और सौ के पाँच नोट।",
      explainHi:
        "इस टेबल में लिखा जाता है कि किस नोट के कितने नोट हैं। 'पीसेज़' यानी गिनती। सब नोटों का जोड़ नीचे लिखी कुल रक़म के बिल्कुल बराबर होना चाहिए। 2000 वाली लाइन खाली छोड़ें। आप नीचे के बटन से भी गिनती बदल सकते हैं।",
      box: px(792, 175, 178, 163),
      noteRows: ROWS.map(([value, top, bottom]) => ({
        value,
        count: px(841, top + 1, 36, bottom - top - 2),
        amount: px(879, top + 1, 72, bottom - top - 2),
      })),
    },
    {
      id: "amountWords",
      type: "amountWords",
      derivedFrom: "amount",
      labelEn: "₹ (शब्दों में)/₹ (in words)",
      labelHi: "रक़म शब्दों में",
      questionHi:
        "इस बॉक्स में वही रक़म अंग्रेज़ी शब्दों में लिखनी होती है। मैंने यह आपके लिए बना दिया है। रसीद वाले हिस्से में भी यही लिखिए।",
      explainHi:
        "बैंक रक़म को अंकों और शब्दों, दोनों में माँगता है, ताकि कोई गलती या छेड़छाड़ न हो सके। स्क्रीन पर लिखे शब्द वैसे ही उतार दीजिए।",
      box: px(455, 321, 233, 23),
      copyBoxes: [px(50, 294, 316, 12)],
    },
    {
      id: "mobile",
      type: "selfFill",
      optional: true,
      labelEn: "Tele./Mobile No.",
      labelHi: "मोबाइल नंबर",
      findHi: "आपका अपना दस अंकों का नंबर",
      questionHi:
        "यहाँ अपना मोबाइल नंबर लिखिए। इसे भी मुझे बताने की ज़रूरत नहीं। पैसे जमा होने का मैसेज इसी नंबर पर आता है।",
      checkHi: "गिनकर देखिए, पूरे दस अंक लिखे हैं?",
      explainHi:
        "यह आपका अपना मोबाइल नंबर है, दस अंकों का। अगर नहीं लिखना चाहते, तो 'छोड़ो' बोलिए।",
      box: px(472, 202, 80, 16),
    },
    {
      id: "pan",
      type: "selfFill",
      critical: true,
      showIf: { field: "amount", minAmount: PAN_REQUIRED_FROM },
      labelEn: "PAN/GIR No. for amount of 50,000/- & above",
      labelHi: "पैन नंबर",
      findHi: "पैन कार्ड",
      questionHi:
        "पचास हज़ार या उससे ज़्यादा रुपये जमा करने पर पैन नंबर ज़रूरी है। इसे मुझे मत बताइए। पैन कार्ड देखकर इसी लाइन के पास साफ़-साफ़ लिखिए, क्योंकि इस पर्ची में इसके लिए अलग बॉक्स नहीं है।",
      checkHi:
        "पैन कार्ड से मिलाकर देखिए: पहले पाँच अंग्रेज़ी अक्षर, फिर चार अंक, फिर एक अक्षर। सब सही है?",
      explainHi:
        "पैन कार्ड पर दस अक्षरों का एक नंबर होता है। GIR पुराना नंबर है, आज कल पैन ही लिखा जाता है।",
      box: px(552, 206, 222, 13),
    },
    {
      id: "cheques",
      type: "info",
      labelEn: "बैंक एवं शाखा/Bank & Branch · चैक सं./Cheque No.",
      labelHi: "चेक वाली टेबल",
      questionHi: "यह टेबल चेक जमा करने के लिए है। आप नकद जमा कर रहे हैं, इसलिए इसे खाली छोड़ दीजिए।",
      explainHi:
        "अगर कभी चेक जमा करें, तो यहाँ चेक वाले बैंक और शाखा का नाम और चेक नंबर लिखा जाता है। चेक के पैसे उसके क्लियर होने के बाद ही खाते में आते हैं।",
      box: px(391, 223, 384, 93),
    },
    {
      id: "signature",
      type: "info",
      labelEn: "जमाकर्ता के हस्ताक्षर/Depositor's Signature",
      labelHi: "जमाकर्ता के हस्ताक्षर",
      questionHi: "नीचे दाईं तरफ़ का यह बॉक्स आपके हस्ताक्षर के लिए है। बाकी सब लिखने के बाद, यहाँ अपने हस्ताक्षर कीजिए।",
      explainHi:
        "जमाकर्ता यानी जो व्यक्ति पैसे जमा करने आया है, यानी आप। अगर आप हस्ताक्षर नहीं करते, तो अँगूठा लगा सकते हैं।",
      box: px(855, 357, 115, 26),
    },
    {
      id: "bankUse",
      type: "info",
      labelEn: "FOR OFFICE USE ONLY · QUEUE NO. · JOURNAL NO. · Signatures",
      labelHi: "सिर्फ़ बैंक के लिए",
      questionHi:
        "'फ़ॉर ऑफ़िस यूज़ ओनली', क्यू नंबर, जर्नल नंबर और बाकी हस्ताक्षर वाले बॉक्स बैंक का कर्मचारी भरेगा। इन्हें खाली छोड़ दीजिए।",
      explainHi: "जहाँ भी 'ऑफ़िस यूज़' या 'बैंक यूज़' लिखा हो, वहाँ आपको कुछ नहीं लिखना है।",
      box: px(391, 344, 464, 40),
      copyBoxes: [px(50, 337, 316, 52)],
    },
    {
      id: "counterfoil",
      type: "info",
      labelEn: "Counterfoil (left part)",
      labelHi: "आपकी रसीद वाला हिस्सा",
      questionHi:
        "बाईं तरफ़ का छोटा हिस्सा आपकी रसीद है। इसमें भी तारीख़, खाता नंबर, नाम, रक़म और शब्दों में रक़म वैसे ही लिखिए। टेबल की पहली लाइन में 'CASH' लिखकर उसके आगे रक़म लिखिए। बैंक इस पर मुहर लगाकर आपको वापस देगा, इसे संभाल कर रखिए।",
      explainHi: "इसे काउंटरफ़ॉइल कहते हैं। यह इस बात का सबूत है कि आपने पैसे जमा किए।",
      box: px(45, 35, 325, 360),
    },
  ],
};
