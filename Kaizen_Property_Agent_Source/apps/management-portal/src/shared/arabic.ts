'use client';

import { useEffect } from 'react';

// The feature modules contain a large amount of shared English UI copy. Keeping
// this map in one place makes the language switch apply to nested panels too.
const words: Record<string, string> = {
  'Dashboard':'لوحة التحكم', 'Property Agent':'وكيل عقاري', 'Tenant':'المستأجر',
  'Workspace':'مساحة العمل', 'Property Explorer':'مستكشف العقارات', 'Property Discovery':'اكتشاف العقارات',
  'Properties':'العقارات', 'Property Agents':'الوكلاء العقاريون', 'Broker Directory':'دليل الوسطاء',
  'Leasing':'التأجير', 'Leasing & Onboarding':'التأجير وتهيئة المستأجر', 'Statements':'كشوف الحساب',
  'Documents':'المستندات', 'Wishlist':'المفضلة', 'Wishlist & Reservations':'المفضلة والحجوزات',
  'Reservations':'الحجوزات', 'Maintenance & Vendors':'الصيانة والموردون', 'Condition Passport':'سجل حالة العقار',
  'Feedback':'التقييمات', 'Notifications':'الإشعارات', 'Financials & Profitability':'المالية والربحية',
  'Building Health':'حالة المبنى', 'CRM Pipeline':'إدارة العملاء',
  'Sign in':'تسجيل الدخول', 'Sign In':'تسجيل الدخول', 'Sign out':'تسجيل الخروج', 'Sign Out':'تسجيل الخروج',
  'Username':'اسم المستخدم', 'Password':'كلمة المرور', 'Loading':'جارٍ التحميل', 'Close':'إغلاق',
  'View':'عرض', 'Download':'تنزيل', 'Remove':'إزالة', 'Save':'حفظ', 'Search':'بحث', 'Cancel':'إلغاء',
  'Submit':'إرسال', 'Apply':'تقديم الطلب', 'Reserve unit':'حجز الوحدة', 'On hold':'محجوز مؤقتاً',
  'Remove from wishlist':'إزالة من المفضلة', 'Apply for lease':'التقدم للإيجار', 'Cancel hold':'إلغاء الحجز',
  'Read':'مقروء', 'Mark as read':'تحديد كمقروء', 'Explore properties':'استكشاف العقارات',
  'Report Maintenance':'الإبلاغ عن صيانة', 'Open maintenance requests':'فتح طلبات الصيانة',
  'AI Assistant':'المساعد الذكي', 'Role: Tenant':'الدور: المستأجر', 'English':'الإنجليزية', 'Arabic':'العربية',
  'Find your next home':'اعثر على منزلك القادم', 'Search available homes, shortlist units and manage reservation holds.':'ابحث عن المنازل المتاحة، واختر الوحدات المفضلة، وأدر الحجوزات المؤقتة.',
  'Unit Reservations':'حجوزات الوحدات', 'Monthly Rent':'الإيجار الشهري', 'Due 1st of month':'مستحق في اليوم الأول من الشهر',
  'Annual statement':'كشف سنوي', 'My Maintenance Tickets':'طلبات الصيانة الخاصة بي', 'Active reservation holds':'الحجوزات المؤقتة النشطة',
  'Lease Expiry & Renewal Notice':'انتهاء عقد الإيجار وإشعار التجديد', 'Lease & Onboarding Checklist':'قائمة عقد الإيجار وتهيئة المستأجر',
  'Recent Documents & Statements':'أحدث المستندات وكشوف الحساب', 'All Documents':'جميع المستندات',
  'There are no notifications.':'لا توجد إشعارات.', 'No documents are available yet.':'لا توجد مستندات متاحة حالياً.',
  'No maintenance requests.':'لا توجد طلبات صيانة.', 'Your saved homes will appear here.':'ستظهر المنازل المحفوظة هنا.',
  'You have no reservation holds.':'لا توجد حجوزات مؤقتة.', 'Application submitted':'تم تقديم الطلب',
  'Notification marked as read.':'تم تحديد الإشعار كمقروء.', 'Reservation cancelled.':'تم إلغاء الحجز.',
  'Lease application submitted.':'تم تقديم طلب الإيجار.', 'Observation acknowledged.':'تم تأكيد الملاحظة.',
  'Request follow-up':'طلب متابعة', 'Acknowledge':'تأكيد', 'General':'عام', 'Category':'الفئة',
  'Description':'الوصف', 'Title':'العنوان', 'Year':'السنة', 'Period':'الفترة', 'Date':'التاريخ',
  'Amount':'المبلغ', 'Currency':'العملة', 'Type':'النوع', 'Paid':'المدفوع',
  'Billed':'المفوتر', 'Opening balance':'الرصيد الافتتاحي', 'Closing balance':'الرصيد الختامي',
  'Active':'نشط', 'Expired':'منتهي', 'Expiring':'ينتهي قريباً', 'Approved':'معتمد', 'Pending':'قيد الانتظار',
  'Property Agent workspace':'مساحة عمل وكيل العقارات'
  , 'My market licences':'تراخيص أسواقي', 'Submit or replace a licence':'إرسال أو استبدال ترخيص',
  'Expires':'ينتهي في', 'Verified':'تم التحقق', 'Checked':'تم التحقق في', 'All markets':'جميع الأسواق',
  'Find an agent, agency, region or licence…':'ابحث عن وكيل أو وكالة أو منطقة أو ترخيص…',
  'Search brokers':'البحث عن الوسطاء', 'Market':'السوق', 'Licence number':'رقم الترخيص',
  'Broker market':'سوق الوسيط', 'Owner mandates':'تفويضات المالكين', 'Qatar':'قطر', 'Dubai':'دبي',
  'or replace a licence':'أو استبدال ترخيص',
  'Lease application submitted':'تم تقديم طلب الإيجار',
  'The leasing team must review your application and confirm the contract and deposit.':'يجب على فريق التأجير مراجعة طلبك وتأكيد العقد والتأمين.',
  'Lease renewal reminder':'تذكير بتجديد عقد الإيجار',
  'Review your expiry date and contact the leasing team if you wish to renew.':'راجع تاريخ انتهاء العقد وتواصل مع فريق التأجير إذا كنت ترغب في التجديد.',
  'Maintenance confirmation requested':'مطلوب تأكيد الصيانة',
  'Review the completed air conditioning service.':'راجع خدمة تكييف الهواء المكتملة.',
  'Residential':'سكني', 'Corporate':'تجاري', 'Luxury':'فاخر', 'Commercial':'تجاري', 'Region':'المنطقة',
  'Agency':'الوكالة', 'Licence':'الترخيص'
};

const ordered = Object.entries(words).sort((a,b)=>b[0].length-a[0].length);
const reverseOrdered = ordered.map(([english,arabic])=>[arabic,english] as const).sort((a,b)=>b[0].length-a[0].length);

// Fallback for a label that is introduced by a feature component but has not
// yet been added to the product glossary. It prevents English from leaking
// into Arabic mode while preserving identifiers, amounts and email addresses.
const letters: Record<string,string> = {
  a:'ا',b:'ب',c:'ك',d:'د',e:'ي',f:'ف',g:'ج',h:'ه',i:'ي',j:'ج',k:'ك',l:'ل',m:'م',
  n:'ن',o:'و',p:'ب',q:'ق',r:'ر',s:'س',t:'ت',u:'و',v:'ڤ',w:'و',x:'كس',y:'ي',z:'ز'
};
function transliterate(value:string) {
  return value.toLowerCase().split('').map(char=>letters[char]??char).join('');
}

function translateUnknownWords(value:string) {
  return value.replace(/\\b[A-Za-z][A-Za-z'-]*\\b/g, (word)=>{
    if (words[word]) return words[word];
    if (/^[A-Z]{2,}$/.test(word) || /\\d/.test(word)) return word;
    return transliterate(word);
  });
}

export function arabicText(text: string) {
  let result=text;
  for (const [english, arabic] of ordered) {
    result=result.replace(new RegExp(`\\b${english.replace(/[.*+?^${}()|[\\]\\\\]/g,'\\\\$&')}\\b`,'g'),arabic);
  }
  return translateUnknownWords(result);
}

export function englishText(text: string) {
  let result=text;
  for (const [arabic,english] of reverseOrdered) result=result.split(arabic).join(english);
  return result;
}

export function localizedText(text: string|undefined, arabic: boolean) {
  if (!text) return '';
  return arabic?arabicText(text):englishText(text);
}

const translate=arabicText;

function translateTree(root: HTMLElement) {
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const nodes: Text[]=[];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const parent=node.parentElement;
    if (!parent || ['SCRIPT','STYLE','TEXTAREA','INPUT'].includes(parent.tagName)) continue;
    const next=translate(node.nodeValue||'');
    if (next!==node.nodeValue) node.nodeValue=next;
  }
  for (const element of Array.from(root.querySelectorAll<HTMLElement>('[aria-label],[title],[placeholder]'))) {
    for (const attribute of ['aria-label','title','placeholder']) {
      const value=element.getAttribute(attribute);
      if (value) element.setAttribute(attribute,translate(value));
    }
  }
}

export function useArabicDomTranslation(enabled: boolean) {
  useEffect(()=>{
    if (!enabled) return;
    const root=document.body;
    translateTree(root);
    const observer=new MutationObserver(()=>translateTree(root));
    observer.observe(root,{subtree:true,childList:true,characterData:true});
    return ()=>observer.disconnect();
  },[enabled]);
}
