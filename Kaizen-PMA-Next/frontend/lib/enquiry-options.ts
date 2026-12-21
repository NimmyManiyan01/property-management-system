/** Choices offered by the enquiry forms and accepted by /api/demo-requests: [stored value, Arabic label]. */
export type Option = readonly [value: string, arabic: string];

export const cities: readonly Option[] = [
  ['Doha', 'الدوحة'], ['Lusail', 'لوسيل'], ['Al Rayyan', 'الريان'], ['Al Wakrah', 'الوكرة'],
  ['Dubai', 'دبي'], ['Abu Dhabi', 'أبوظبي'], ['Sharjah', 'الشارقة'], ['Ajman', 'عجمان'], ['Ras Al Khaimah', 'رأس الخيمة'],
  ['Other', 'أخرى'],
];
export const roles: readonly Option[] = [['Owner', 'مالك'], ['Property Agent', 'وكيل عقاري'], ['Property Developer', 'مطوّر عقاري']];
export const propertyTypes: readonly Option[] = [['Residential', 'سكني'], ['Commercial', 'تجاري'], ['Mixed-use', 'متعدد الاستخدامات']];
export const topics: readonly Option[] = [['Product demo', 'عرض توضيحي'], ['Pricing', 'الأسعار'], ['Tenant access', 'وصول المستأجر'], ['Support', 'الدعم'], ['Partnership', 'الشراكات'], ['Privacy request', 'طلب يخص الخصوصية'], ['Other', 'أخرى']];
export const trades: readonly Option[] = [['Air conditioning', 'التكييف'], ['Electrical', 'الكهرباء'], ['Plumbing', 'السباكة'], ['Cleaning', 'التنظيف'], ['Pest control', 'مكافحة الآفات'], ['General maintenance', 'الصيانة العامة'], ['Other', 'أخرى']];
export const plans: readonly Option[] = [['Core Operations', 'العمليات الأساسية'], ['Enterprise Dubai', 'مؤسسات دبي'], ['Private Deployment', 'النشر الخاص']];
export const billing: readonly Option[] = [['Monthly', 'شهري'], ['Annual', 'سنوي']];

export const accepts = (options: readonly Option[], value: string) => options.some(([option]) => option === value);
