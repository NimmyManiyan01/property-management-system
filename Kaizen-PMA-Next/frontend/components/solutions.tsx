'use client';

import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { useArabic } from '@/lib/language';
import { SitePage } from './site-page';

type Pair = readonly [en: string, ar: string];
type Solution = { name: Pair; lede: Pair; does: readonly (readonly [Pair, Pair])[]; access: Pair; action: Pair; href: string };

const solutions: Record<string, Solution> = {
  'company-administrators': {
    name: ['Company Administrators', 'مديرو الشركات'],
    lede: ['Set up the company, decide who can do what, and see every portfolio in one place.', 'جهّز الشركة وحدد صلاحيات كل شخص وتابع جميع المحافظ من مكان واحد.'],
    does: [
      [['Company and branches', 'الشركة والفروع'], ['Set up branches, cities, currency and portfolios.', 'إعداد الفروع والمدن والعملة والمحافظ.']],
      [['Users and roles', 'المستخدمون والأدوار'], ['Give each person only the access their work needs.', 'امنح كل شخص الصلاحيات التي يحتاجها عمله فقط.']],
      [['Approval limits', 'حدود الموافقات'], ['Choose which quotes and expenses need a second approval.', 'حدد العروض والمصروفات التي تحتاج إلى موافقة إضافية.']],
      [['Compliance checklists', 'قوائم الامتثال'], ['Follow registration and utility steps for Qatar and Dubai.', 'تابع خطوات التسجيل والخدمات في قطر ودبي.']],
      [['Portfolio reports', 'تقارير المحافظ'], ['Occupancy, arrears, lease expiry and maintenance backlog.', 'الإشغال والمتأخرات وانتهاء العقود وأعمال الصيانة المتراكمة.']],
      [['Audit history', 'سجل التدقيق'], ['See who changed a record, and when.', 'اعرف من عدّل السجل ومتى.']],
    ],
    access: ['Administrators manage their own company only. Other companies on Kaizen stay separate.', 'يدير المسؤولون شركتهم فقط، وتبقى الشركات الأخرى على كايزن منفصلة.'],
    action: ['Request a Demo', 'طلب عرض توضيحي'], href: '/#demo',
  },
  'property-agents': {
    name: ['Property Agents', 'الوكلاء العقاريون'],
    lede: ['Take a property from enquiry to signed lease, and keep every renewal on time.', 'تابع العقار من الاستفسار حتى توقيع العقد، وأنجز كل تجديد في موعده.'],
    does: [
      [['Enquiries and viewings', 'الاستفسارات والمعاينات'], ['Log enquiries, book viewings and send offers.', 'سجّل الاستفسارات واحجز المعاينات وأرسل العروض.']],
      [['Lease preparation', 'إعداد عقود الإيجار'], ['Prepare leases, addenda, renewals and move-outs.', 'أعدّ العقود والملاحق والتجديدات وإجراءات المغادرة.']],
      [['Rent and cheques', 'الإيجارات والشيكات'], ['Track instalments and post-dated cheques to their due dates.', 'تابع الأقساط والشيكات المؤجلة حتى تاريخ الاستحقاق.']],
      [['Registration tracking', 'متابعة التسجيل'], ['Keep Ejari and Qatar lease registration references with the lease.', 'احفظ مراجع إيجاري وتسجيل عقود قطر مع عقد الإيجار.']],
      [['Broker directory', 'دليل الوسطاء'], ['Record broker licences, permitted activities and expiry dates.', 'سجّل تراخيص الوسطاء وأنشطتهم المسموح بها وتواريخ انتهائها.']],
      [['Tenant requests', 'طلبات المستأجرين'], ['Triage maintenance requests and coordinate vendors.', 'صنّف طلبات الصيانة ونسّق مع مزودي الخدمة.']],
    ],
    access: ['Agents see the properties they are assigned to, and nothing else.', 'يرى الوكيل العقارات المسندة إليه فقط.'],
    action: ['Add Your Properties', 'أضف عقاراتك'], href: '/add-property/agent',
  },
  'property-owners': {
    name: ['Property Owners', 'الملاك'],
    lede: ['Know what your property earned, what it cost and what needs your decision.', 'اعرف ما حققه عقارك من دخل وما كلّفك وما ينتظر قرارك.'],
    does: [
      [['Income and expenses', 'الدخل والمصروفات'], ['Rent, costs and net income for each property.', 'الإيجار والتكاليف وصافي الدخل لكل عقار.']],
      [['Statements', 'كشوف الحساب'], ['Monthly and yearly statements you can download.', 'كشوف شهرية وسنوية يمكنك تنزيلها.']],
      [['Deposits and cheques', 'التأمينات والشيكات'], ['Check deposit balances and the status of each cheque.', 'اطّلع على أرصدة التأمين وحالة كل شيك.']],
      [['Repair approvals', 'موافقات الصيانة'], ['Compare quotes and approve work before it starts.', 'قارن العروض ووافق على العمل قبل بدئه.']],
      [['Documents', 'المستندات'], ['Title deeds, leases and certificates in one place.', 'سندات الملكية والعقود والشهادات في مكان واحد.']],
      [['Shared ownership', 'الملكية المشتركة'], ['Income and costs split by each owner’s share.', 'توزيع الدخل والتكاليف بحسب حصة كل مالك.']],
    ],
    access: ['Owners see only the properties they own or are authorised to view.', 'يرى المالك العقارات التي يملكها أو المصرح له بها فقط.'],
    action: ['Add Your Property', 'أضف عقارك'], href: '/add-property/owner',
  },
  tenants: {
    name: ['Tenants', 'المستأجرون'],
    lede: ['Everything about your home: your lease, your payments and your requests.', 'كل ما يخص منزلك: عقدك ومدفوعاتك وطلباتك.'],
    does: [
      [['Lease and documents', 'العقد والمستندات'], ['Read your lease, notices and receipts at any time.', 'اطّلع على عقدك والإشعارات والإيصالات في أي وقت.']],
      [['Rent schedule', 'جدول الإيجار'], ['See what is due, when, and what has been paid.', 'اعرف المستحق وموعده وما تم دفعه.']],
      [['Maintenance requests', 'طلبات الصيانة'], ['Report a problem with photos and agree an access time.', 'أبلغ عن المشكلة مع الصور واتفق على موعد الدخول.']],
      [['Job progress', 'متابعة التنفيذ'], ['Follow the visit, then confirm the work is done.', 'تابع الزيارة ثم أكّد إنجاز العمل.']],
      [['Utility setup guidance', 'إرشادات الخدمات'], ['Step-by-step guidance for Kahramaa and DEWA.', 'إرشادات خطوة بخطوة لكهرماء وديوا.']],
      [['Move-in and move-out', 'الدخول والمغادرة'], ['Room-by-room condition checks with photos.', 'فحص حالة كل غرفة مع الصور.']],
    ],
    access: ['Tenants see their own lease, payments and requests. The property manager opens this access.', 'يرى المستأجر عقده ومدفوعاته وطلباته فقط، ويفتح مدير العقار هذا الوصول.'],
    action: ['Ask About Tenant Access', 'اسأل عن وصول المستأجر'], href: '/contact?topic=tenant',
  },
  'maintenance-providers': {
    name: ['Maintenance Providers', 'مزودو الصيانة'],
    lede: ['Receive clear jobs, send quotes and get finished work approved.', 'استلم أعمالًا واضحة وأرسل عروضك واحصل على اعتماد العمل المنجز.'],
    does: [
      [['Job offers', 'عروض العمل'], ['Accept or decline jobs that match your trade and area.', 'اقبل أو ارفض الأعمال المناسبة لتخصصك ومنطقتك.']],
      [['Itemised quotes', 'عروض أسعار مفصلة'], ['Labour, parts, tax and call-out shown separately.', 'تظهر العمالة وقطع الغيار والضريبة ورسوم الزيارة كل على حدة.']],
      [['Technicians', 'الفنيون'], ['Assign your team and schedule each visit.', 'كلّف فريقك وحدد موعد كل زيارة.']],
      [['Job updates', 'تحديثات العمل'], ['On the way, arrived, in progress, completed.', 'في الطريق، وصل، قيد التنفيذ، مكتمل.']],
      [['Completion evidence', 'إثبات الإنجاز'], ['Before and after photos, report and warranty.', 'صور قبل وبعد وتقرير وضمان.']],
      [['Invoices', 'الفواتير'], ['Checked against the approved quote and completed work.', 'تُراجع مقابل العرض المعتمد والعمل المنجز.']],
    ],
    access: ['Licence and insurance are checked before activation. Technicians see only the jobs assigned to them.', 'يُراجع الترخيص والتأمين قبل التفعيل، ويرى الفني الأعمال المسندة إليه فقط.'],
    action: ['Apply as a Provider', 'قدّم طلب انضمام'], href: '/maintenance-provider',
  },
};

export function SolutionPage({ role }: { role: string }) {
  const arabic = useArabic();
  const t = (pair: Pair) => pair[arabic ? 1 : 0];
  const solution = solutions[role];

  return <SitePage arabic={arabic} eyebrow={t(['Kaizen workspaces', 'مساحات عمل كايزن'])} title={t(solution.name)} lede={t(solution.lede)}>
    <nav className="site-tabs" aria-label={t(['Workspaces', 'مساحات العمل'])}>
      {Object.entries(solutions).map(([id, item]) => <Link key={id} href={`/solutions/${id}`} scroll={false} aria-current={id === role ? 'page' : undefined}>{t(item.name)}</Link>)}
    </nav>
    <ul className="site-grid">
      {solution.does.map(([title, body]) => <li key={title[0]} className="site-card">
        <h2><Check size={18} aria-hidden="true" /> {t(title)}</h2><p>{t(body)}</p>
      </li>)}
    </ul>
    <div className="site-callout">
      <div><h2>{t(['Who sees what', 'من يرى ماذا'])}</h2><p>{t(solution.access)}</p></div>
      <div className="site-actions">
        <Link href={solution.href} className="landing-btn landing-btn-primary">{t(solution.action)} <ArrowRight size={17} aria-hidden="true" /></Link>
      </div>
    </div>
  </SitePage>;
}
