import { Plus } from 'lucide-react';
import { PropertyEnquiryForm } from './property-enquiry-form';
import './landing-end.css';

const text = {
  en: {
    title: 'Frequently asked questions',
    items: [
      ['How do I put my property up for rent?', 'Fill in the form on this page with the property type, city and number of units. Our team will contact you to go through the details, photos and documents before anything is published.'],
      ['What documents do I need to rent out my property?', 'Usually the title deed, your ID or passport, the tenant’s ID and a signed lease. The lease is then registered: with Ejari in Dubai, or the lease registration office in Qatar. Requirements can change, so check the current list before you sign.'],
      ['How will I know if my tenant has paid the rent?', 'Each rent instalment and cheque is shown with its due date and status, so you can see what is paid, what is due and what is late. Your owner statement brings the income and costs together.'],
      ['Something is broken in my home. What should I do?', 'Report it to your property manager with a short description and photos, then agree a time for the visit. You can follow the job until it is done. If there is a fire, a gas smell or any danger, call the emergency services first.'],
      ['Will I be asked before money is spent on repairs?', 'Yes, for quotes above the limit set for your property. You see the quote first and work starts only after you approve it. Smaller repairs are arranged by your property manager.'],
    ],
  },
  ar: {
    title: 'الأسئلة الشائعة',
    items: [
      ['كيف أعرض عقاري للإيجار؟', 'املأ النموذج في هذه الصفحة بنوع العقار والمدينة وعدد الوحدات. سيتواصل معك فريقنا لمراجعة التفاصيل والصور والمستندات قبل نشر أي شيء.'],
      ['ما المستندات التي أحتاجها لتأجير عقاري؟', 'عادةً سند الملكية وهويتك أو جواز سفرك وهوية المستأجر وعقد إيجار موقّع. ثم يُسجَّل العقد في إيجاري في دبي أو لدى مكتب تسجيل عقود الإيجار في قطر. قد تتغير المتطلبات، لذا راجع القائمة الحالية قبل التوقيع.'],
      ['كيف أعرف أن المستأجر دفع الإيجار؟', 'يظهر كل قسط وشيك مع تاريخ استحقاقه وحالته، فتعرف ما دُفع وما هو مستحق وما تأخر. ويجمع كشف حساب المالك الدخل والتكاليف معًا.'],
      ['هناك عطل في منزلي. ماذا أفعل؟', 'أبلغ مدير العقار بوصف قصير وصور، ثم اتفقا على موعد الزيارة. يمكنك متابعة العمل حتى يكتمل. وإذا كان هناك حريق أو رائحة غاز أو أي خطر، فاتصل بخدمات الطوارئ أولًا.'],
      ['هل ستُطلب موافقتي قبل الإنفاق على الإصلاحات؟', 'نعم، للعروض التي تتجاوز الحد المعتمد لعقارك. ترى عرض السعر أولًا ولا يبدأ العمل إلا بعد موافقتك. أما الإصلاحات الأصغر فيرتبها مدير العقار.'],
    ],
  },
};

export function LandingFaq({ arabic }: { arabic: boolean }) {
  const t = arabic ? text.ar : text.en;
  return <section id="faq" className="landing-section faq-section" dir={arabic ? 'rtl' : 'ltr'} aria-labelledby="faq-title">
    <div>
    <h2 id="faq-title">{t.title}</h2>
    <div className="faq-list">
      {t.items.map(([question, answer], index) => <details key={index} name="landing-faq">
        <summary>{question} <Plus size={20} aria-hidden="true" /></summary>
        <p>{answer}</p>
      </details>)}
    </div>
    </div>
    <PropertyEnquiryForm arabic={arabic} />
  </section>;
}
