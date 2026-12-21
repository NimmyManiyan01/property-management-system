import { ChevronDown } from 'lucide-react';

const text = {
  en: {
    title: 'Architecture & Governance FAQ',
    items: [
      ['How are Dubai portfolios and AED ledgers structured?', 'Each company keeps its own properties, buildings, units and leases. Rent, deposits, expenses and owner shares post to a ledger in the local currency: AED in Dubai, QAR in Qatar. Security deposits are held separately and are never counted as rental income.'],
      ['Why is Broker Directory placed inside the Property Agent workspace?', 'Agents work with brokers day to day, so licence details and permitted activities sit where they are needed. Access still follows the role: each person sees only the properties they are assigned to.'],
      ['Can tenants select maintenance vendors or close complaints in Dubai?', 'Tenants report the issue, add photos and agree an access time. The manager chooses the vendor, and quotes above a set amount go to the owner for approval. A request closes once the tenant or manager confirms the work, and it can be reopened if there is a dispute.'],
    ],
  },
  ar: {
    title: 'أسئلة البنية والحوكمة',
    items: [
      ['كيف تُنظَّم محافظ دبي ودفاتر الدرهم؟', 'تحتفظ كل شركة بعقاراتها ومبانيها ووحداتها وعقودها. تُقيَّد الإيجارات والتأمينات والمصروفات وحصص الملاك في دفتر بالعملة المحلية: الدرهم في دبي والريال في قطر. وتُحفظ مبالغ التأمين منفصلة ولا تُحتسب ضمن دخل الإيجار.'],
      ['لماذا يوجد دليل الوسطاء داخل مساحة الوكيل العقاري؟', 'يعمل الوكلاء مع الوسطاء يوميًا، لذا توجد بيانات الترخيص والأنشطة المسموح بها حيث يحتاجون إليها. ويبقى الوصول بحسب الدور: يرى كل شخص العقارات المسندة إليه فقط.'],
      ['هل يمكن للمستأجرين اختيار مزودي الصيانة أو إغلاق الشكاوى في دبي؟', 'يُبلغ المستأجر عن المشكلة ويضيف الصور ويتفق على موعد الدخول. يختار المدير مزود الخدمة، وتُرسل العروض التي تتجاوز حدًا معينًا إلى المالك للموافقة. يُغلق الطلب بعد تأكيد المستأجر أو المدير إنجاز العمل، ويمكن إعادة فتحه عند وجود خلاف.'],
    ],
  },
};

export function GovernanceFaq({ arabic }: { arabic: boolean }) {
  const t = arabic ? text.ar : text.en;
  return <div dir={arabic ? 'rtl' : 'ltr'}>
    <h2>{t.title}</h2>
    {t.items.map(([question, answer], index) => <details key={index} name="governance-faq"><summary>{question} <ChevronDown size={20} aria-hidden="true" /></summary><p>{answer}</p></details>)}
  </div>;
}
