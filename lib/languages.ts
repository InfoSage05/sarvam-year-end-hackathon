export type RegionalLang =
  | "en-IN"
  | "hinglish"
  | "hi-IN"
  | "bn-IN"
  | "ta-IN"
  | "te-IN"
  | "kn-IN"
  | "ml-IN"
  | "mr-IN"
  | "gu-IN"
  | "pa-IN"
  | "od-IN";

export interface SarvamLangOption {
  code: RegionalLang;
  label: string;
  native: string;
  ttsCode: string;
  chatInstruction: string;
}

export const SARVAM_LANGUAGES: SarvamLangOption[] = [
  {
    code: "hinglish",
    label: "Hinglish",
    native: "Hinglish (Bro Mode)",
    ttsCode: "hi-IN",
    chatInstruction: "Reply in natural casual Hinglish (Hindi written in English letters mixed with simple English gym and hostel terms, like a friendly Indian college gym trainer).",
  },
  {
    code: "en-IN",
    label: "English",
    native: "English (India)",
    ttsCode: "en-IN",
    chatInstruction: "Reply in clear, friendly Indian English.",
  },
  {
    code: "hi-IN",
    label: "Hindi",
    native: "हिन्दी",
    ttsCode: "hi-IN",
    chatInstruction: "Reply in natural Hindi (Devanagari script) using simple hostel food and gym words.",
  },
  {
    code: "bn-IN",
    label: "Bengali",
    native: "বাংলা",
    ttsCode: "bn-IN",
    chatInstruction: "Reply in natural Bengali (বাংলা) using friendly gym trainer tone.",
  },
  {
    code: "ta-IN",
    label: "Tamil",
    native: "தமிழ்",
    ttsCode: "ta-IN",
    chatInstruction: "Reply in natural Tamil (தமிழ்) using friendly gym trainer tone.",
  },
  {
    code: "te-IN",
    label: "Telugu",
    native: "తెలుగు",
    ttsCode: "te-IN",
    chatInstruction: "Reply in natural Telugu (తెలుగు) using friendly gym trainer tone.",
  },
  {
    code: "kn-IN",
    label: "Kannada",
    native: "ಕನ್ನಡ",
    ttsCode: "kn-IN",
    chatInstruction: "Reply in natural Kannada (ಕನ್ನಡ) using friendly gym trainer tone.",
  },
  {
    code: "ml-IN",
    label: "Malayalam",
    native: "മലയാളം",
    ttsCode: "ml-IN",
    chatInstruction: "Reply in natural Malayalam (മലയാളം) using friendly gym trainer tone.",
  },
  {
    code: "mr-IN",
    label: "Marathi",
    native: "मराठी",
    ttsCode: "mr-IN",
    chatInstruction: "Reply in natural Marathi (मराठी) using friendly gym trainer tone.",
  },
  {
    code: "gu-IN",
    label: "Gujarati",
    native: "ગુજરાતી",
    ttsCode: "gu-IN",
    chatInstruction: "Reply in natural Gujarati (ગુજરાતી) using friendly gym trainer tone.",
  },
  {
    code: "pa-IN",
    label: "Punjabi",
    native: "ਪੰਜਾਬੀ",
    ttsCode: "pa-IN",
    chatInstruction: "Reply in natural Punjabi (ਪੰਜਾਬੀ) using friendly gym trainer tone.",
  },
  {
    code: "od-IN",
    label: "Odia",
    native: "ଓଡ଼ିଆ",
    ttsCode: "od-IN",
    chatInstruction: "Reply in natural Odia (ଓଡ଼ିଆ) using friendly gym trainer tone.",
  },
];

export function getSarvamLang(code?: string): SarvamLangOption {
  return SARVAM_LANGUAGES.find((l) => l.code === code) ?? SARVAM_LANGUAGES[0]!;
}
