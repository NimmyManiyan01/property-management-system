'use client';

import { cities, propertyTypes, roles } from '@/lib/enquiry-options';
import { emailField, EnquiryForm, nameField, phoneField } from './enquiry-form';

/** "Tell us about your property". Pass `role` to preselect who is writing. */
export function PropertyEnquiryForm({ arabic, role }: { arabic: boolean; role?: string }) {
  return <EnquiryForm key={role} id="your-property" kind="property" arabic={arabic}
    title={['Tell us about your property', 'أخبرنا عن عقارك']}
    lede={['Share a few details and our team will contact you.', 'شاركنا بعض التفاصيل وسيتواصل معك فريقنا.']}
    submit={['Send Property Details', 'إرسال تفاصيل العقار']}
    success={['Thank you. Your property details have been received.', 'شكرًا، تم استلام تفاصيل عقارك.']}
    fields={[
      nameField, phoneField, emailField,
      { name: 'role', type: 'select', label: ['I am a', 'صفتك'], options: roles, value: role },
      { name: 'propertyType', type: 'select', label: ['Property type', 'نوع العقار'], options: propertyTypes },
      { name: 'city', type: 'select', label: ['City', 'المدينة'], options: cities },
      { name: 'units', type: 'number', label: ['Number of units', 'عدد الوحدات'] },
      { name: 'message', label: ['Notes', 'ملاحظات'], optional: true, wide: 'mobile', maxLength: 600 },
    ]} />;
}
