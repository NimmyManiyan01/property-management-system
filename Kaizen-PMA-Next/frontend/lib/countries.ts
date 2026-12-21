/** Country calling codes, keyed by ISO code. Names come from the browser, so English and Arabic both work. */
const codes = 'QA974 AE971 SA966 KW965 BH973 OM968 '
  + 'AF93 AL355 DZ213 AS1684 AD376 AO244 AI1264 AG1268 AR54 AM374 AW297 AU61 AT43 AZ994 BS1242 BD880 BB1246 BY375 BE32 BZ501 BJ229 BM1441 BT975 BO591 BA387 BW267 BR55 VG1284 BN673 BG359 BF226 BI257 '
  + 'KH855 CM237 CA1 CV238 KY1345 CF236 TD235 CL56 CN86 CO57 KM269 CG242 CD243 CK682 CR506 CI225 HR385 CU53 CW599 CY357 CZ420 DK45 DJ253 DM1767 DO1809 EC593 EG20 SV503 GQ240 ER291 EE372 SZ268 ET251 '
  + 'FO298 FJ679 FI358 FR33 GF594 PF689 GA241 GM220 GE995 DE49 GH233 GI350 GR30 GL299 GD1473 GP590 GU1671 GT502 GN224 GW245 GY592 HT509 HN504 HK852 HU36 IS354 IN91 ID62 IR98 IQ964 IE353 IL972 IT39 '
  + 'JM1876 JP81 JO962 KZ7 KE254 KI686 XK383 KG996 LA856 LV371 LB961 LS266 LR231 LY218 LI423 LT370 LU352 MO853 MG261 MW265 MY60 MV960 ML223 MT356 MH692 MQ596 MR222 MU230 MX52 FM691 MD373 MC377 MN976 ME382 MS1664 MA212 MZ258 MM95 '
  + 'NA264 NR674 NP977 NL31 NC687 NZ64 NI505 NE227 NG234 KP850 MK389 MP1670 NO47 PK92 PW680 PS970 PA507 PG675 PY595 PE51 PH63 PL48 PT351 PR1787 RE262 RO40 RU7 RW250 KN1869 LC1758 PM508 VC1784 WS685 SM378 ST239 SN221 RS381 SC248 SL232 SG65 SX1721 SK421 SI386 SB677 SO252 ZA27 KR82 SS211 ES34 LK94 SD249 SR597 SE46 CH41 SY963 '
  + 'TW886 TJ992 TZ255 TH66 TL670 TG228 TO676 TT1868 TN216 TR90 TM993 TC1649 TV688 UG256 UA380 GB44 US1 UY598 UZ998 VU678 VA39 VE58 VN84 VI1340 WF681 YE967 ZM260 ZW263';

export type Country = { iso: string; dial: string; en: string; ar: string; search: string };

/** Lower case, without accents or Arabic letter variants, so "Cote" finds "Côte d’Ivoire" and "الامارات" finds "الإمارات". */
const plain = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0655]/g, '').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const alsoKnownAs: Record<string, string> = { AE: 'uae emirates dubai', SA: 'ksa', GB: 'uk england britain', US: 'usa america', TR: 'turkey', CZ: 'czech republic', CD: 'drc' };

let list: Country[] | undefined;

/** Gulf countries first, then the rest by English name. */
export function countries(): Country[] {
  if (list) return list;
  const en = new Intl.DisplayNames(['en'], { type: 'region' });
  const ar = new Intl.DisplayNames(['ar'], { type: 'region' });
  const all = codes.split(' ').map(code => {
    const iso = code.slice(0, 2);
    const names = { en: en.of(iso) ?? iso, ar: ar.of(iso) ?? iso };
    return { iso, dial: `+${code.slice(2)}`, ...names, search: plain(`${names.en} ${names.ar} ${iso} ${alsoKnownAs[iso] ?? ''}`) };
  });
  list = [...all.slice(0, 6), ...all.slice(6).sort((a, b) => a.en.localeCompare(b.en))];
  return list;
}

/** Matches the start of any word in a country's name, or its calling code. */
export function findCountries(query: string): Country[] {
  const digits = query.trim().replace(/^(\+|00)/, '');
  if (/^\d+$/.test(digits)) return countries().filter(country => country.dial.slice(1).startsWith(digits));
  const wanted = plain(query.trim());
  return wanted ? countries().filter(country => ` ${country.search}`.includes(` ${wanted}`) || country.search.includes(` ال${wanted}`)) : countries();
}

/** Splits a full international number, such as one filled in by the browser, into its country and the rest. */
export function splitNumber(value: string): { country: Country; number: string } | null {
  const full = value.trim().replace(/^00/, '+').replace(/[^+\d]/g, '');
  if (!/^\+\d{5,}$/.test(full)) return null;
  const country = countries().filter(item => full.startsWith(item.dial))
    .sort((a, b) => b.dial.length - a.dial.length || Number(b.iso === 'US') - Number(a.iso === 'US'))[0];
  return country ? { country, number: full.slice(country.dial.length) } : null;
}
