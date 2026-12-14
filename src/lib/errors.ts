import type { ErrorRecord } from "./types";
import { uid } from "./utils";

export interface ErrorCatalogEntry {
  code: string;
  category: ErrorRecord["category"];
  titleAr: string;
  causeAr: string;
  fixStepsAr: string[];
  severity: "low" | "medium" | "high" | "critical";
}

export const ERROR_CATALOG: Record<string, ErrorCatalogEntry> = {
  "ERR-1001": {
    code: "ERR-1001",
    category: "permission",
    titleAr: "رفض صلاحية الوصول للملفات",
    causeAr: "المتصفح أو المستخدم رفض منح صلاحية القراءة عبر File System Access API للملف أو المجلد المحدد.",
    fixStepsAr: [
      "اضغط على زر «إعادة منح الصلاحية» من صفحة التخزين والصلاحيات.",
      "عند ظهور نافذة المتصفح، اختر «السماح / Allow» لقراءة المجلد.",
      "تأكد أنك لا تستخدم وضع التصفح الخفي (Incognito) لأنه يمنع حفظ الصلاحيات الدائمة."
    ],
    severity: "medium",
  },
  "ERR-1002": {
    code: "ERR-1002",
    category: "permission",
    titleAr: "المتصفح لا يدعم الوصول المباشر للمجلدات",
    causeAr: "متصفحك الحالي (مثل Safari أو Firefox) لا يدعم showDirectoryPicker بالكامل.",
    fixStepsAr: [
      "تم التبديل تلقائياً لوضع اختيار الملفات القياسي المتوافق مع جهازك.",
      "لأفضل تجربة بدون إعادة اختيار الملفات، استخدم Chrome أو Edge أو Brave أو Opera."
    ],
    severity: "low",
  },
  "ERR-1003": {
    code: "ERR-1003",
    category: "permission",
    titleAr: "انتهت صلاحية مقبض الملف المحفوظ",
    causeAr: "تم نقل الملف من مكانه الأصلي على الجهاز أو إعادة تسميته أو حذفه، أو أعاد المتصفح تعيين الصلاحية.",
    fixStepsAr: [
      "افتح صفحة «التخزين والصلاحيات» واضغط «تفعيل الوصول التلقائي».",
      "إذا تم نقل الملف، أعد استيراده من موقعه الجديد وسيتم تحديث المرجع تلقائياً."
    ],
    severity: "medium",
  },
  "ERR-2001": {
    code: "ERR-2001",
    category: "storage",
    titleAr: "امتلاء مساحة التخزين المحلية (Quota Exceeded)",
    causeAr: "المساحة المخصصة لـ OPFS أو IndexedDB وصلت للحد الأقصى في المتصفح.",
    fixStepsAr: [
      "افتح صفحة «التخزين» واضغط «تنظيف كاش الأغلفة المؤقت» أو أفرغ سلة المحذوفات.",
      "فعّل «التخزين الدائم (Persistent Storage)» لزيادة الحصة المتاحة.",
      "استخدم ربط المجلد المباشر بدلاً من وضع النسخ الاحتياطي لتوفير المساحة."
    ],
    severity: "high",
  },
  "ERR-2002": {
    code: "ERR-2002",
    category: "storage",
    titleAr: "تعذر تهيئة نظام الملفات الخاص OPFS",
    causeAr: "واجهة Origin Private File System غير متاحة في هذا السياق (غالباً بسبب تصفح خفي أو HTTP غير آمن).",
    fixStepsAr: [
      "تأكد من فتح التطبيق عبر HTTPS أو localhost.",
      "اخرج من وضع التصفح الخفي؛ سيستخدم التطبيق IndexedDB كبديل تلقائي للأغلفة."
    ],
    severity: "low",
  },
  "ERR-3001": {
    code: "ERR-3001",
    category: "codec",
    titleAr: "صيغة أو كودك صوت/فيديو غير مدعوم",
    causeAr: "الملف يستخدم ترميزاً (مثل HEVC/H.265 أو AC3 أو DTS) لا يدعمه محرك المتصفح الحالي مباشرة.",
    fixStepsAr: [
      "جرّب تشغيل الملف في متصفح يدعم كودك أوسع (مثل Edge أو Safari لـ HEVC).",
      "حوّل الملف إلى MP4 (H.264/AAC) أو WebM (VP9/Opus) للتوافق الشامل 100%."
    ],
    severity: "medium",
  },
  "ERR-3002": {
    code: "ERR-3002",
    category: "codec",
    titleAr: "توقف تشغيل الوسائط بشكل مفاجئ",
    causeAr: "حدث خطأ فك تشفير أثناء القراءة أو انقطع الـ Stream الخاص بالملف.",
    fixStepsAr: [
      "أعد تشغيل الملف أو أعد التحقق من صلاحية المجلد.",
      "إذا كان رابطاً خارجياً، تحقق من اتصال الإنترنت أو اختر جودة أقل."
    ],
    severity: "medium",
  },
  "ERR-3042": {
    code: "ERR-3042",
    category: "codec",
    titleAr: "تعذر تهيئة معادل الصوت (Web Audio CORS)",
    causeAr: "مصدر الصوت الخارجي لا يسمح بقراءة موجاته الصوتية عبر Web Audio API بسبب سياسة CORS.",
    fixStepsAr: [
      "الصوت سيستمر بالعمل بشكل طبيعي عبر المشغل الأساسي.",
      "لتفعيل الـ Visualizer ومعادل الصوت 10-Band، حمّل الملف محلياً أو استخدم رابطاً مباشراً يدعم CORS."
    ],
    severity: "low",
  },
  "ERR-4001": {
    code: "ERR-4001",
    category: "network",
    titleAr: "الجهاز غير متصل بالإنترنت",
    causeAr: "حاولت فتح رابط خارجي أو جلب بيانات من السيرفر أثناء وضع الأوفلاين.",
    fixStepsAr: [
      "جميع ملفاتك المحلية والمساعد الذكي ومحركات التشغيل تعمل 100% بدون إنترنت.",
      "اتصل بالإنترنت لتشغيل أو تحليل الروابط الخارجية."
    ],
    severity: "low",
  },
  "ERR-4002": {
    code: "ERR-4002",
    category: "network",
    titleAr: "رابط خارجي غير صالح",
    causeAr: "النص الملصق ليس رابط HTTP/HTTPS صحيحاً أو يشير إلى عنوان داخلي محظور.",
    fixStepsAr: [
      "تأكد أن الرابط يبدأ بـ https:// وأنه منسوخ بالكامل من المنصة الأصلية.",
      "المنصات المدعومة: YouTube, Spotify, SoundCloud, Vimeo, TikTok, Twitch, Apple Music, Anghami, Deezer والروابط المباشرة."
    ],
    severity: "low",
  },
  "ERR-4005": {
    code: "ERR-4005",
    category: "network",
    titleAr: "تعذر جلب بيانات الرابط من الخادم",
    causeAr: "المنصة حظرت طلب الفحص المؤقت أو انتهت مهلة الاتصال، أو التطبيق يعمل في وضع الاستضافة الثابتة.",
    fixStepsAr: [
      "تم التبديل تلقائياً لوضع التضمين السريع (Instant Embed) ليعمل الرابط فوراً.",
      "للروابط المباشرة، تأكد أن الخادم يسمح بالوصول العام."
    ],
    severity: "low",
  },
  "ERR-5001": {
    code: "ERR-5001",
    category: "pdf",
    titleAr: "تعذر فتح أو رسم ملف PDF",
    causeAr: "الملف قد يكون محمياً بكلمة مرور، أو تالفاً، أو تعذر تحميل عامل PDF.js.",
    fixStepsAr: [
      "تأكد أن ملف الـ PDF غير محمي بكلمة مرور.",
      "أعد تحميل الصفحة مرة واحدة بالإنترنت ليتخزن pdf.worker.min.mjs في الكاش الأوفلاين."
    ],
    severity: "medium",
  },
  "ERR-6001": {
    code: "ERR-6001",
    category: "ocr",
    titleAr: "فشل محرك استخراج النصوص (OCR)",
    causeAr: "تعذر تحميل نموذج اللغة (ara/eng) لأول مرة أو الصورة بدقة منخفضة جداً.",
    fixStepsAr: [
      "في أول استخدام لـ OCR فقط، يتطلب تنزيل نموذج اللغة (يُحفظ بعدها أوفلاين تلقائياً).",
      "تأكد من وضوح الصورة أو ارفع دقة العرض من الإعدادات ثم أعد المحاولة."
    ],
    severity: "medium",
  },
  "ERR-7001": {
    code: "ERR-7001",
    category: "storage",
    titleAr: "تعذر المزامنة مع قاعدة البيانات السحابية",
    causeAr: "الخادم يعمل في وضع أوفلاين أو استضافة ثابتة (GitHub Pages) بدون PostgreSQL.",
    fixStepsAr: [
      "لا تقلق — جميع بياناتك محفوظة بالكامل محلياً في IndexedDB وOPFS بأمان تام.",
      "المزامنة السحابية تعمل تلقائياً فقط عند وجود خادم Node.js وPostgreSQL نشط."
    ],
    severity: "low",
  },
  "ERR-7002": {
    code: "ERR-7002",
    category: "storage",
    titleAr: "فشل حفظ نسخة احتياطية على الخادم",
    causeAr: "حدث خطأ أثناء إرسال بيانات المزامنة إلى /api/sync.",
    fixStepsAr: ["البيانات محفوظة محلياً بالفعل؛ أعد المحاولة لاحقاً عند توفر الاتصال."],
    severity: "low",
  },
  "ERR-8001": {
    code: "ERR-8001",
    category: "export",
    titleAr: "تعذر تصدير الملف المعدل",
    causeAr: "تعذر قراءة الملف الأصلي أو أن المتصفح لا يدعم ترميز MediaRecorder المطلوب للفيديو.",
    fixStepsAr: [
      "تأكد من وجود صلاحية قراءة للملف الأصلي.",
      "لتصدير MP3 بالوسوم الجديدة تأكد أن الملف الأصلي بصيغة MP3 سليمة.",
      "لتصدير فيديو بالفلاتر استخدم Chrome أو Edge لدعم WebM/VP9 الكامل."
    ],
    severity: "medium",
  },
  "ERR-9001": {
    code: "ERR-9001",
    category: "pwa",
    titleAr: "تعذر تسجيل Service Worker",
    causeAr: "المتصفح منع تسجيل الـ Service Worker (وضع خاص أو سياق غير HTTPS).",
    fixStepsAr: [
      "افتح التطبيق عبر رابط HTTPS أو localhost في نافذة عادية.",
      "حدّث الصفحة مرة واحدة لتفعيل التخزين الأوفلاين الكامل."
    ],
    severity: "low",
  },
  "ERR-9999": {
    code: "ERR-9999",
    category: "general",
    titleAr: "خطأ غير متوقع في النظام",
    causeAr: "حدث استثناء برمجي غير مصنف أثناء تنفيذ العملية.",
    fixStepsAr: [
      "انسخ رقم الخطأ وأرسله للمساعد الذكي لتحليل السجل التقني الحي.",
      "أعد المحاولة أو حدّث الصفحة (بياناتك محفوظة محلياً)."
    ],
    severity: "high",
  },
};

export function createErrorRecord(
  code: string,
  detail?: string,
  context?: Record<string, unknown>
): ErrorRecord {
  const entry = ERROR_CATALOG[code] || ERROR_CATALOG["ERR-9999"];
  return {
    id: uid("err"),
    code: entry.code,
    category: entry.category,
    titleAr: entry.titleAr,
    message: entry.causeAr,
    detail,
    context,
    timestamp: Date.now(),
  };
}

export function buildErrorDiagnosis(codeRaw: string, liveLogs: ErrorRecord[]): string {
  const normalized = codeRaw.toUpperCase().replace(/\s+/g, "");
  const code = normalized.startsWith("ERR-") ? normalized : `ERR-${normalized.replace(/^ERR/, "")}`;
  const entry = ERROR_CATALOG[code];
  const recent = liveLogs.find((e) => e.code === code);

  if (!entry) {
    return `الكود **${code}** مش موجود في فهرس الأخطاء الرسمي بتاعي. تأكد إنك نسخته صح (مثلاً \`ERR-3042\` أو \`ERR-1001\`). لو ظهرلك خطأ تاني ابعتهولي وهفحصه فوراً!`;
  }

  const sevLabel =
    entry.severity === "critical"
      ? "🔴 حرج"
      : entry.severity === "high"
      ? "🟠 مرتفع"
      : entry.severity === "medium"
      ? "🟡 متوسط"
      : "🟢 بسيط";

  const lines = [
    `### تشخيص الكود \`${entry.code}\` — ${entry.titleAr}`,
    `**التصنيف:** ${entry.category.toUpperCase()} | **الخطورة:** ${sevLabel}`,
    ``,
    `**السبب الدقيق:**`,
    entry.causeAr,
  ];

  if (recent) {
    lines.push(
      ``,
      `**من السجل التقني الحي (Live Telemetry):**`,
      `- وقت الحدوث: ${new Date(recent.timestamp).toLocaleString("ar-EG")}`,
      recent.detail ? `- التفاصيل التقنية: \`${recent.detail}\`` : `- لا توجد تفاصيل إضافية.`
    );
    if (recent.context && Object.keys(recent.context).length > 0) {
      lines.push(`- السياق: \`${JSON.stringify(recent.context).slice(0, 240)}\``);
    }
  }

  lines.push(``, `**خطوات الحل الفورية:**`);
  entry.fixStepsAr.forEach((step, i) => lines.push(`${i + 1}. ${step}`));

  return lines.join("\n");
}
