export type Text = { en: string; ar: string };
export type SampleProperty = { id: string; code: string; name: Text; area: Text; units: number; occupancy: number; width: number; height: number };

/** Illustrative records. `id` doubles as the image file name; `width`/`height` are the cutout's pixel size. */
export const sampleProperties: SampleProperty[] = [
  { id: 'dubai-marina', code: 'DXB-PROP-001', name: { en: 'Dubai Marina Residences', ar: 'مساكن دبي مارينا' }, area: { en: 'Dubai Marina', ar: 'دبي مارينا' }, units: 48, occupancy: 94.2, width: 729, height: 820 },
  { id: 'downtown', code: 'DXB-PROP-002', name: { en: 'Downtown Boulevard Suites', ar: 'أجنحة بوليفارد وسط المدينة' }, area: { en: 'Downtown Dubai', ar: 'وسط مدينة دبي' }, units: 32, occupancy: 96.8, width: 708, height: 834 },
  { id: 'palm-jumeirah', code: 'DXB-PROP-003', name: { en: 'Palm Jumeirah Villas', ar: 'فلل نخلة جميرا' }, area: { en: 'Palm Jumeirah', ar: 'نخلة جميرا' }, units: 16, occupancy: 100, width: 909, height: 557 },
  { id: 'business-bay', code: 'DXB-PROP-004', name: { en: 'Business Bay Towers', ar: 'أبراج الخليج التجاري' }, area: { en: 'Business Bay', ar: 'الخليج التجاري' }, units: 42, occupancy: 93.5, width: 732, height: 810 },
  { id: 'dubai-hills', code: 'DXB-PROP-005', name: { en: 'Dubai Hills Courtyard Residences', ar: 'مساكن دبي هيلز كورتيارد' }, area: { en: 'Dubai Hills', ar: 'دبي هيلز' }, units: 28, occupancy: 95, width: 902, height: 522 },
  { id: 'jbr', code: 'DXB-PROP-006', name: { en: 'JBR Beachfront Residences', ar: 'مساكن جي بي آر الشاطئية' }, area: { en: 'Jumeirah Beach Residence', ar: 'جميرا بيتش ريزيدنس' }, units: 36, occupancy: 94.5, width: 859, height: 693 },
];
