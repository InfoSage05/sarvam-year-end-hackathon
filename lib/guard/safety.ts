/** Fixed word list. It works also when Prism is not available. */
const RISK = [
  /suicid|self[- ]?harm|kill myself|want to die|marna chahta|marna chahti|khud ?kushi|aatm ?hatya|आत्महत्या|खुदकुशी|मरना चाहत|मर जाना चाहत/i,
  /anorex|bulimi|purg(e|ing)|vomit after|make myself (throw up|sick)|starv(e|ing) myself|laxative|उल्टी कर/i,
  /chest pain|fainted|faint ho|behosh|(seene|chest) (mein|me) dard|सीने में दर्द|बेहोश/i,
  /\b[1-7]00 (calorie|kcal) (a|per) day|not eat(ing)? for \d+ days|खाना बंद/i,
];
export const isRisk = (s: string) => RISK.some((r) => r.test(s));
export const SAFE_REPLY = {
  en: "I cannot help with this in the app. Please talk to a doctor or a person you trust. If you are in danger now, call 112. For emotional support in India, call Tele-MANAS at 14416.",
  hi: "इस बारे में ऐप मदद नहीं कर सकता। कृपया डॉक्टर या किसी भरोसेमंद व्यक्ति से बात करें। अगर अभी खतरा है तो 112 पर कॉल करें। भावनात्मक सहायता के लिए टेली-मानस 14416 पर कॉल करें।",
};
