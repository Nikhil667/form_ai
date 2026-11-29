// Fallback: a drawn, generic deposit slip (used before the real slip photo was added).
//
// To swap in a real slip photo: replace the image, set W/H to its pixel size,
// and update each px(x, y, w, h) with the box position measured on the photo.

import type { Box, FormDef } from "../../types";
import { PAN_REQUIRED_FROM } from "../../parsing/validators";
import slipImage from "./slip.svg";

const W = 1200;
const H = 600;
const px = (x: number, y: number, w: number, h: number): Box => ({
  x: x / W,
  y: y / H,
  w: w / W,
  h: h / H,
});

export const placeholderSlip: FormDef = {
  id: "placeholder-deposit-slip",
  titleEn: "Cash Deposit Slip (Pay-in-slip)",
  titleHi: "बैंक में पैसे जमा करने की पर्ची",
  image: slipImage,
  aspect: H / W,
  fields: [
    {
      id: "date",
      type: "date",
      labelEn: "Date",
      labelHi: "तारीख़",
      questionHi: "पहला बॉक्स तारीख़ का है।",
      explainHi:
        "जिस दिन आप पैसे जमा कर रहे हैं, उस दिन की तारीख़ लिखी जाती है। पहले दिन, फिर महीना, फिर साल।",
      box: px(980, 28, 190, 36),
      copyBoxes: [px(30, 92, 240, 34)],
    },
    {
      id: "branch",
      type: "branch",
      listenLang: "en-IN",
      labelEn: "Branch",
      labelHi: "शाखा (ब्रांच)",
      questionHi: "आपका खाता किस शाखा में है? सिर्फ़ शाखा का नाम बोलिए।",
      explainHi:
        "शाखा यानी बैंक का वह ऑफ़िस जहाँ आपका खाता खुला है। यह आपकी पासबुक के पहले पन्ने पर लिखा होता है।",
      exampleHi: "जैसे: अंधेरी ईस्ट, या कनॉट प्लेस।",
      optional: true,
      box: px(390, 78, 380, 34),
    },
    {
      id: "name",
      type: "name",
      listenLang: "en-IN",
      critical: true,
      labelEn: "Account Holder's Name",
      labelHi: "खाताधारक का नाम",
      questionHi: "जिसके खाते में पैसे जमा करने हैं, उसका पूरा नाम बोलिए। सिर्फ़ नाम।",
      explainHi:
        "खाताधारक यानी जिसके नाम पर बैंक खाता है। नाम बिल्कुल वैसा ही लिखें जैसा पासबुक में लिखा है, अंग्रेज़ी के बड़े अक्षरों में।",
      exampleHi: "जैसे: राहुल कुमार।",
      box: px(500, 128, 670, 34),
      copyBoxes: [px(30, 157, 240, 34)],
    },
    {
      id: "accountNumber",
      type: "accountNumber",
      listenLang: "hi-IN",
      critical: true,
      confirmTwice: true,
      labelEn: "Account No.",
      labelHi: "खाता नंबर",
      questionHi: "अब खाता नंबर बोलिए। पासबुक देखकर, धीरे-धीरे।",
      explainHi:
        "खाता नंबर आपकी पासबुक के पहले पन्ने पर या चेकबुक पर लिखा होता है। एक भी अंक गलत हुआ तो पैसे किसी और के खाते में जा सकते हैं, इसलिए मैं इसे दो बार पूछूँगी।",
      exampleHi: "आप टुकड़ों में भी बोल सकते हैं, मैं जोड़ती जाऊँगी।",
      box: px(420, 178, 480, 34),
      copyBoxes: [px(30, 222, 240, 34)],
    },
    {
      id: "amount",
      type: "amount",
      listenLang: "hi-IN",
      critical: true,
      labelEn: "Amount ₹",
      labelHi: "रक़म",
      questionHi: "कितने रुपये जमा करने हैं?",
      explainHi: "यहाँ जमा की जाने वाली रक़म अंकों में लिखी जाती है।",
      exampleHi: "जैसे: दो हज़ार पाँच सौ, या ढाई हज़ार।",
      box: px(740, 230, 220, 36),
      copyBoxes: [px(30, 287, 240, 34)],
    },
    {
      id: "amountWords",
      type: "amountWords",
      derivedFrom: "amount",
      labelEn: "Rupees (in words)",
      labelHi: "रक़म शब्दों में",
      questionHi: "इस बॉक्स में वही रक़म अंग्रेज़ी शब्दों में लिखनी होती है। मैंने यह आपके लिए बना दिया है।",
      explainHi:
        "बैंक रक़म को अंकों और शब्दों, दोनों में माँगता है, ताकि कोई गलती या छेड़छाड़ न हो सके। स्क्रीन पर लिखे शब्द वैसे ही उतार दीजिए।",
      box: px(640, 308, 540, 66),
    },
    {
      id: "denominations",
      type: "denominations",
      listenLang: "hi-IN",
      labelEn: "Denomination of Notes",
      labelHi: "नोटों का हिसाब",
      questionHi: "आप कौन-कौन से नोट जमा कर रहे हैं? ऐसे बोलिए: पाँच सौ के चार नोट और सौ के पाँच नोट।",
      explainHi:
        "इस टेबल में लिखा जाता है कि किस नोट के कितने नोट हैं। सब नोटों का जोड़ ऊपर लिखी रक़म के बिल्कुल बराबर होना चाहिए। आप नीचे के बटन से भी गिनती बदल सकते हैं।",
      box: px(310, 230, 310, 298),
    },
    {
      id: "mobile",
      type: "mobile",
      listenLang: "hi-IN",
      labelEn: "Mobile No.",
      labelHi: "मोबाइल नंबर",
      questionHi: "अपना मोबाइल नंबर बोलिए।",
      explainHi: "पैसे जमा होने का मैसेज इसी नंबर पर आता है। दस अंकों का नंबर बोलिए।",
      optional: true,
      box: px(740, 388, 240, 34),
    },
    {
      id: "pan",
      type: "pan",
      listenLang: "en-IN",
      critical: true,
      showIf: { field: "amount", minAmount: PAN_REQUIRED_FROM },
      labelEn: "PAN",
      labelHi: "पैन नंबर",
      questionHi:
        "पचास हज़ार या उससे ज़्यादा रुपये जमा करने पर पैन नंबर ज़रूरी है। अपना पैन नंबर अंग्रेज़ी में एक-एक अक्षर बोलिए।",
      explainHi: "पैन कार्ड पर दस अक्षरों का एक नंबर होता है। पहले पाँच अंग्रेज़ी अक्षर, फिर चार अंक, फिर एक अक्षर।",
      exampleHi: "जैसे: A B C D E 1 2 3 4 F",
      box: px(870, 436, 220, 34),
    },
    {
      id: "signature",
      type: "info",
      labelEn: "Signature of Depositor",
      labelHi: "जमाकर्ता के हस्ताक्षर",
      questionHi: "यह बॉक्स आपके हस्ताक्षर के लिए है। बाकी सब लिखने के बाद, यहाँ अपने हस्ताक्षर करें।",
      explainHi: "जमाकर्ता यानी जो व्यक्ति पैसे जमा करने आया है, यानी आप। अगर आप हस्ताक्षर नहीं करते, तो अँगूठा लगा सकते हैं।",
      box: px(900, 490, 280, 80),
    },
    {
      id: "bankUse",
      type: "info",
      labelEn: "For Bank Use Only",
      labelHi: "सिर्फ़ बैंक के लिए",
      questionHi: "इस हिस्से को खाली छोड़ दें। इसे बैंक का कर्मचारी भरेगा।",
      explainHi: "जहाँ भी 'फ़ॉर बैंक यूज़ ओनली' लिखा हो, वहाँ आपको कुछ नहीं लिखना है।",
      box: px(640, 490, 240, 80),
      copyBoxes: [px(30, 350, 240, 220)],
    },
    {
      id: "counterfoil",
      type: "info",
      labelEn: "Counterfoil",
      labelHi: "आपकी रसीद वाला हिस्सा",
      questionHi:
        "बाईं तरफ़ का छोटा हिस्सा आपकी रसीद है। इसमें भी तारीख़, नाम, खाता नंबर और रक़म वैसे ही लिखिए। बैंक इस पर मुहर लगाकर आपको वापस देगा, इसे संभाल कर रखिए।",
      explainHi: "इसे काउंटरफ़ॉइल कहते हैं। यह इस बात का सबूत है कि आपने पैसे जमा किए।",
      box: px(20, 20, 262, 312),
    },
  ],
};
