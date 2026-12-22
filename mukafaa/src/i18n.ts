import type { Country, Reason } from "./gratuity";

export type Lang = "ar" | "en";

export interface Copy {
  name: string;
  title: string;
  other: string;
  theme: string;
  country: string;
  countries: Record<Country, string>;
  start: string;
  end: string;
  basic: string;
  allowances: string;
  allowancesHint: string;
  aeHint: string;
  unpaid: string;
  reason: string;
  reasons: Record<Reason, string>;
  reasonHints: Partial<Record<Reason, string>>;
  currency: Record<Country, string>;
  due: string;
  after: (y: string) => string;
  errDates: string;
  errOrder: string;
  errWage: string;
  chart: string;
  chartHint: string;
  sliderValue: (date: string, amount: string) => string;
  years: string;
  legendMain: string;
  legendFull: string;
  how: string;
  band1: (y: string, sa: boolean) => string;
  band2: (y: string) => string;
  gross: string;
  share: string;
  shareNone: string;
  shareNames: { third: string; twoThirds: string };
  cap: string;
  total: string;
  wait: (date: string, amount: string, more: string) => string;
  resignedInstead: (amount: string) => string;
  aeSame: string;
  aeCapped: string;
  copy: string;
  copied: string;
  copyFailed: string;
  print: string;
  law: string;
  note: string;
  by: string;
}

export const T: Record<Lang, Copy> = {
  ar: {
    name: "مكافأة",
    title: "كم مكافأة نهاية خدمتك؟",
    other: "English",
    theme: "تبديل الوضع الليلي",
    country: "بلد العمل",
    countries: { sa: "السعودية", ae: "الإمارات" },
    start: "أول يوم عمل",
    end: "آخر يوم عمل",
    basic: "الراتب الأساسي الشهري",
    allowances: "البدلات الشهرية الثابتة",
    allowancesHint: "السكن والنقل وغيرهما من البدلات الثابتة",
    aeHint: "تُحسب المكافأة في الإمارات على الراتب الأساسي وحده، للعامل الأجنبي بدوام كامل.",
    unpaid: "أيام الغياب بدون أجر",
    reason: "سبب انتهاء العمل",
    reasons: { ended: "انتهاء العقد أو إنهاؤه من صاحب العمل", resigned: "استقالة", protected: "حالة خاصة بمكافأة كاملة" },
    reasonHints: {
      protected: "قوة قاهرة، أو عاملة أنهت العقد خلال 6 أشهر من زواجها أو 3 أشهر من الولادة (المادة 87).",
    },
    currency: { sa: "ر.س", ae: "د.إ" },
    due: "المبلغ المستحق",
    after: (y) => `(سنوات الخدمة: ${y})`,
    errDates: "أدخل تاريخي بداية العمل ونهايته لحساب المكافأة.",
    errOrder: "آخر يوم عمل يجب أن يكون بعد أول يوم عمل.",
    errWage: "أدخل راتبك الشهري لحساب المكافأة.",
    chart: "المكافأة حسب مدة الخدمة",
    chartHint: "اسحب المؤشر لتجرّب تاريخاً آخر لترك العمل.",
    sliderValue: (date, amount) => `آخر يوم ${date}، المكافأة ${amount}`,
    years: "سنوات الخدمة",
    legendMain: "عند الاستقالة",
    legendFull: "عند انتهاء العقد",
    how: "كيف حُسب المبلغ",
    band1: (y, sa) => `أول خمس سنوات: ${y} × ${sa ? "نصف شهر" : "21 يوماً"}`,
    band2: (y) => `السنوات التالية: ${y} × شهر كامل`,
    gross: "المكافأة الكاملة",
    share: "النسبة المستحقة",
    shareNone: "لا تُستحق",
    shareNames: { third: "الثلث", twoThirds: "الثلثان" },
    cap: "الحد الأقصى: أجر سنتين",
    total: "المستحق",
    wait: (date, amount, more) => `إذا كان آخر يوم عمل لك ${date}، يصبح المبلغ ${amount}، أي أكثر بـ ${more}.`,
    resignedInstead: (amount) => `لو انتهى العمل باستقالتك في التاريخ نفسه لكان المبلغ ${amount}.`,
    aeSame: "القانون الإماراتي يحدد حساباً واحداً، سواء استقلت أو انتهى عقدك.",
    aeCapped: "بلغت الحد الأقصى، فلا يزيد المبلغ مع سنوات خدمة إضافية.",
    copy: "نسخ الملخص",
    copied: "تم النسخ",
    copyFailed: "تعذّر النسخ",
    print: "طباعة",
    law: "الأساس النظامي",
    note: "تقدير للاسترشاد وليس استشارة قانونية، ولا يشمل الفصل التأديبي ولا إنهاء العمل في فترة التجربة. قد يمنحك عقدك أكثر من الحد النظامي، وقد تُخصم مبالغ مستحقة عليك. تبقى بياناتك في متصفحك ولا تُرسل إلى أي مكان.",
    by: "من أعمال أنس أبو نحل",
  },
  en: {
    name: "Mukafaa",
    title: "What is your end-of-service award?",
    other: "العربية",
    theme: "Switch dark mode",
    country: "Where you work",
    countries: { sa: "Saudi Arabia", ae: "UAE" },
    start: "First day of work",
    end: "Last day of work",
    basic: "Monthly basic salary",
    allowances: "Fixed monthly allowances",
    allowancesHint: "Housing, transport and other fixed allowances",
    aeHint: "The UAE award is based on basic salary only, for full-time foreign workers.",
    unpaid: "Unpaid days of absence",
    reason: "Why the job ended",
    reasons: { ended: "Contract ended, or the employer ended it", resigned: "Resignation", protected: "Special case with a full award" },
    reasonHints: {
      protected: "Force majeure, or a woman leaving within 6 months of marriage or 3 months of childbirth (Article 87).",
    },
    currency: { sa: "SAR", ae: "AED" },
    due: "Amount due",
    after: (y) => `(years of service: ${y})`,
    errDates: "Enter your first and last day of work to see the award.",
    errOrder: "The last day of work must be after the first day.",
    errWage: "Enter your monthly salary to see the award.",
    chart: "Award by length of service",
    chartHint: "Drag the marker to try another leaving date.",
    sliderValue: (date, amount) => `Last day ${date}, award ${amount}`,
    years: "Years of service",
    legendMain: "If you resign",
    legendFull: "If the contract ends",
    how: "How it adds up",
    band1: (y, sa) => `First five years: ${y} × ${sa ? "half a month" : "21 days"}`,
    band2: (y) => `Later years: ${y} × one month`,
    gross: "Full award",
    share: "Share you receive",
    shareNone: "None",
    shareNames: { third: "One third", twoThirds: "Two thirds" },
    cap: "Cap: two years' wage",
    total: "Due",
    wait: (date, amount, more) => `If your last day were ${date}, the award would be ${amount}. That is ${more} more.`,
    resignedInstead: (amount) => `If you had resigned on the same date, it would be ${amount}.`,
    aeSame: "UAE law sets one formula, whether you resign or your contract ends.",
    aeCapped: "You have reached the cap, so more years of service add nothing.",
    copy: "Copy summary",
    copied: "Copied",
    copyFailed: "Could not copy",
    print: "Print",
    law: "Legal basis",
    note: "An estimate for guidance, not legal advice. It does not cover dismissal for misconduct or leaving during probation. Your contract may give more than the legal minimum, and amounts you owe may be deducted. Your details stay in your browser and are not sent anywhere.",
    by: "Built by Anas Abu Nahel",
  },
};

export const LAW: Record<Country, { label: Record<Lang, string>; url: string }> = {
  sa: {
    label: { ar: "نظام العمل السعودي، المواد 84 و85 و87", en: "Saudi Labor Law, Articles 84, 85 and 87" },
    url: "https://hrsd.gov.sa/en/knowledge-centre/articles/317",
  },
  ae: {
    label: { ar: "المرسوم بقانون اتحادي رقم 33 لسنة 2021، المادة 51", en: "Federal Decree-Law 33 of 2021, Article 51" },
    url: "https://www.mohre.gov.ae/assets/download/3bde4984/Federal%20Decree-Law%20No.%2033%20of%202021%20Regarding%20the%20Regulation%20of%20Employment%20Relationship%20and%20its%20amendments_638990571068264034.pdf.aspx",
  },
};
