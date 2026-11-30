// Every English sentence the app speaks or shows. Same keys as hi.ts.
// Written in simple English for people who are not used to formal paperwork.

import type { Strings } from "./hi";

export const en: Strings = {
  months: [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ],
  fullStop: ".",
  rupees: "rupees",

  readback: {
    date: "Date",
    accountNumber: "Account number",
    mobile: "Mobile number",
    pan: "PAN",
    digitsTotal: (n) => `${n} digits in total.`,
    notesOf: (value, count) => `${count} notes of ${value}`,
    notesTotal: (total) => `Total ${total} rupees`,
  },

  // Flow
  welcome: "Hello! I'll help you fill this form, one box at a time. ",
  allDone: "Well done! Everything is ready. Now look at the screen and write each box on your slip.",
  todayIs: (date) => `Today's date is ${date}. Shall we write this?`,
  write: "Write",
  sayYesToContinue: "Say 'yes' to continue.",
  whenReadySayYes: "Okay. Say 'yes' when you're ready.",
  isThisRight: "Is this correct?",
  nowSpeak: "Please answer now.",
  sayAgain: "Please say it again.",
  okSayAgain: "Okay, please say it again.",
  orType: "You can also type it below.",
  pleaseSayYesNo: "Please say 'yes' or 'no'.",
  sayTheDate: "Say the date, for example 29 November.",
  firstQuestion: "This is the first question.",
  skipped: "Okay, let's skip this. ",
  startOver: "Okay, please start from the beginning.",
  heardNothing: "I didn't hear anything. Tap the mic button and speak.",
  spelling: "Spelling",

  // Sensitive fields the user writes themselves
  sayDoneWhenWritten: "Say 'done' when you've written it.",
  takeYourTime: "Okay, take your time. Say 'done' when you've written it.",
  checkAgain:
    "Okay, check it carefully once more. If something is wrong, strike it out and write it again clearly. Say 'yes' when it's all correct.",
  dontTellMe:
    "Stop! This is private information. Please don't say it out loud, to me or to anyone. I haven't saved it. Write it straight onto the form, and say 'done' when you've written it.",
  selfFillDone: "Great! ",

  // Account number safety check (voice-entered IDs on other forms)
  askAgainForSafety: (label) => `To be safe, please say the ${label} once more. I'll compare the two.`,
  bothMatch: "Both times match. Great! ",
  bothDiffer: (a, b) => `The two numbers were different. First: ${a}. Second: ${b}. Let's start again.`,

  // Errors
  notUnderstood: "I didn't understand.",
  noDigits: "I didn't hear any digits.",
  dateNotUnderstood: "I didn't understand the date.",
  nameNotUnderstood: "I didn't understand the name.",
  partialDigits: (n, digits) => `So far I have ${n} digits: ${digits}. Say the rest. Say 'no' if something is wrong.`,

  // Cash notes
  notesNotUnderstood: "I didn't understand the notes. Say it like this: 4 notes of 500 and 5 notes of 100.",
  notesPartlyUnderstood: (bits) => `I didn't understand this part: ${bits}.`,
  notesMatch: "this matches the amount",
  withdrawnNotes:
    "₹2000 notes are still legal tender, but the RBI has withdrawn them. Since October 2023 they are not deposited at bank branches; they go to an RBI office or by India Post. Leave the 2000 row blank on this slip, and tell me the other notes again.",
  notesMismatch: (notes, total, amount, diff) =>
    `You said: ${notes}. That adds up to ${total} rupees, but the amount is ${amount} rupees. The difference is ${diff} rupees. Please count the notes again and tell me.`,

  mic: {
    couldNotStart: "The mic couldn't start. Tap the mic button again, or type below.",
    busy: "Another app is using the mic. Close it and tap again.",
    network: "Internet problem. Voice recognition needs the internet. You can type instead.",
    blocked:
      "Mic permission was not given. Tap the lock (🔒) icon at the top of the browser to allow the mic, or type below.",
    noVoice: "No English voice was found on your phone. Add one in Settings → Text-to-speech. Until then, read the text on screen.",
  },

  ui: {
    appName: "NivaForms",
    appSubtitle: "Your companion for filling forms",
    tagline: "Understand forms in your language. Fill them without anyone's help.",
    trySample: "Start with a bank deposit slip",
    trySampleSub: "Sample: Cash Deposit Slip",
    uploadForm: "Take a photo of your form",
    uploadSoon: "Coming soon",
    uploadSoonDetail: "For any bank, school or hospital form",
    language: "Your language",
    formLanguage: "Form language",
    privacy:
      "NivaForms saves nothing, and everything is cleared when you close the page. To turn your voice into text, your browser sends it to Google's speech service.",
    browserWarning: "Voice works in Chrome or Edge. Here you can type instead.",
    start: "Start",
    yes: "Yes, correct",
    no: "No",
    repeat: "Repeat",
    explain: "Explain",
    back: "Back",
    skip: "Skip",
    next: "Next",
    type: "Type",
    send: "Send",
    typePlaceholder: "Type your answer here…",
    listening: "Listening…",
    tapToSpeak: "Tap to speak",
    speaking: "Speaking…",
    whatToWrite: "Write this",
    whereToWrite: "see the yellow box on the slip",
    alsoWriteHere: "Write the same on the receipt part too",
    reviewTitle: "What to write on the slip",
    reviewSub: "Copy each box exactly as shown below.",
    edit: "Change",
    seeOnSlip: "See on slip",
    selfFill: "🔒 Fill this yourself",
    selfFilledDone: "✓ You wrote it",
    selfFillPending: "Still to do",
    findItIn: "Where to find it",
    writtenIt: "Written",
    checkedIt: "Yes, checked",
    privateField:
      "This is private information. Don't say it out loud, not to me and not to a stranger. Copy it straight onto the form.",
    leaveBlank: "Leave blank",
    signHere: "Sign here",
    notFilled: "Not filled",
    newForm: "New form",
    seeAll: "See the full slip",
    home: "Home",
    mute: "Mute",
    unmute: "Unmute",
    total: "Total",
    amountShouldBe: "Amount",
    checkNotes: "Check",
    step: (n, total) => `${n} / ${total}`,
    comingSoonShort: "soon",
    replay: "Listen again",
    secondCheck: "🔒 Checking a second time…",
    digitsSoFar: (n) => `${n} digits so far`,
    notesDiff: (diff) => `(difference ₹${diff})`,
    notesReviewMismatch: (total, amount) =>
      `⚠ The notes add up to ₹${total}, but the amount is ₹${amount}. Please fill the notes again.`,
    decrease: (v) => `Fewer ₹${v} notes`,
    increase: (v) => `More ₹${v} notes`,
    zoomBadge: "🔍 Zoom",
    openZoom: "Open the slip full screen",
    zoomHint: "Pinch with two fingers to zoom · turn your phone for a bigger view",
    close: "Close",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    wholeSlip: "Whole slip",
    onSlip: "On the slip",
    speakNow: "🎤 Speak now…",
    listenFirst: "🔊 Listen first…",
    more: "More",
  },
};
