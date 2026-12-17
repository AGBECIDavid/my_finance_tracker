// Pays → devise. Partagé entre l'API (validation) et l'interface (sélecteurs).
// Par défaut : Bénin / franc CFA (XOF).

export const DEFAULT_COUNTRY = 'BJ';
export const DEFAULT_CURRENCY = 'XOF';

export const COUNTRIES = [
  // UEMOA — franc CFA (BCEAO)
  { code: 'BJ', name: 'Bénin', currency: 'XOF' },
  { code: 'BF', name: 'Burkina Faso', currency: 'XOF' },
  { code: 'CI', name: "Côte d'Ivoire", currency: 'XOF' },
  { code: 'GW', name: 'Guinée-Bissau', currency: 'XOF' },
  { code: 'ML', name: 'Mali', currency: 'XOF' },
  { code: 'NE', name: 'Niger', currency: 'XOF' },
  { code: 'SN', name: 'Sénégal', currency: 'XOF' },
  { code: 'TG', name: 'Togo', currency: 'XOF' },
  // CEMAC — franc CFA (BEAC)
  { code: 'CM', name: 'Cameroun', currency: 'XAF' },
  { code: 'CF', name: 'Centrafrique', currency: 'XAF' },
  { code: 'CG', name: 'Congo', currency: 'XAF' },
  { code: 'GA', name: 'Gabon', currency: 'XAF' },
  { code: 'GQ', name: 'Guinée équatoriale', currency: 'XAF' },
  { code: 'TD', name: 'Tchad', currency: 'XAF' },
  // Reste de l'Afrique
  { code: 'CD', name: 'RD Congo', currency: 'CDF' },
  { code: 'GH', name: 'Ghana', currency: 'GHS' },
  { code: 'GN', name: 'Guinée', currency: 'GNF' },
  { code: 'NG', name: 'Nigeria', currency: 'NGN' },
  { code: 'MA', name: 'Maroc', currency: 'MAD' },
  { code: 'DZ', name: 'Algérie', currency: 'DZD' },
  { code: 'TN', name: 'Tunisie', currency: 'TND' },
  { code: 'MG', name: 'Madagascar', currency: 'MGA' },
  { code: 'MU', name: 'Maurice', currency: 'MUR' },
  { code: 'RW', name: 'Rwanda', currency: 'RWF' },
  { code: 'KE', name: 'Kenya', currency: 'KES' },
  { code: 'ZA', name: 'Afrique du Sud', currency: 'ZAR' },
  { code: 'EG', name: 'Égypte', currency: 'EGP' },
  // Europe
  { code: 'FR', name: 'France', currency: 'EUR' },
  { code: 'BE', name: 'Belgique', currency: 'EUR' },
  { code: 'DE', name: 'Allemagne', currency: 'EUR' },
  { code: 'ES', name: 'Espagne', currency: 'EUR' },
  { code: 'IT', name: 'Italie', currency: 'EUR' },
  { code: 'LU', name: 'Luxembourg', currency: 'EUR' },
  { code: 'NL', name: 'Pays-Bas', currency: 'EUR' },
  { code: 'PT', name: 'Portugal', currency: 'EUR' },
  { code: 'CH', name: 'Suisse', currency: 'CHF' },
  { code: 'GB', name: 'Royaume-Uni', currency: 'GBP' },
  // Amériques
  { code: 'US', name: 'États-Unis', currency: 'USD' },
  { code: 'CA', name: 'Canada', currency: 'CAD' },
  { code: 'BR', name: 'Brésil', currency: 'BRL' },
  { code: 'HT', name: 'Haïti', currency: 'HTG' },
  // Asie / Moyen-Orient
  { code: 'AE', name: 'Émirats arabes unis', currency: 'AED' },
  { code: 'CN', name: 'Chine', currency: 'CNY' },
  { code: 'IN', name: 'Inde', currency: 'INR' },
  { code: 'JP', name: 'Japon', currency: 'JPY' },
  { code: 'TR', name: 'Turquie', currency: 'TRY' },
];

export const CURRENCIES = {
  XOF: 'Franc CFA (BCEAO)',
  XAF: 'Franc CFA (BEAC)',
  EUR: 'Euro',
  USD: 'Dollar américain',
  GBP: 'Livre sterling',
  CHF: 'Franc suisse',
  CAD: 'Dollar canadien',
  NGN: 'Naira nigérian',
  GHS: 'Cedi ghanéen',
  GNF: 'Franc guinéen',
  CDF: 'Franc congolais',
  MAD: 'Dirham marocain',
  DZD: 'Dinar algérien',
  TND: 'Dinar tunisien',
  MGA: 'Ariary malgache',
  MUR: 'Roupie mauricienne',
  RWF: 'Franc rwandais',
  KES: 'Shilling kényan',
  ZAR: 'Rand sud-africain',
  EGP: 'Livre égyptienne',
  BRL: 'Real brésilien',
  HTG: 'Gourde haïtienne',
  AED: 'Dirham des EAU',
  CNY: 'Yuan chinois',
  INR: 'Roupie indienne',
  JPY: 'Yen japonais',
  TRY: 'Livre turque',
};

export const COUNTRY_CODES = COUNTRIES.map((c) => c.code);
export const CURRENCY_CODES = Object.keys(CURRENCIES);

export const currencyForCountry = (code) =>
  COUNTRIES.find((c) => c.code === code)?.currency ?? DEFAULT_CURRENCY;
