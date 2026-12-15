import { decodeHtmlEntities } from '@/lib/text';

export function isGerman(locale?: string): boolean {
  return locale === 'de';
}

function normalizeLookup(input: string): string {
  return decodeHtmlEntities(input)
    .replace(/[\u2018\u2019\u2032\u0060]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const CATEGORY_NAME_DE_BY_SLUG: Record<string, string> = {
  'ordinateur-portable': 'Laptops & Notebooks',
  'smartphones': 'Smartphones',
  'smartwatches-montres-de-sport': 'Smartwatches & Sportuhren',
  'tablette-2': 'Tablets',
  'smartphone-gaming': 'Gaming-Smartphones',
  'smartwatches': 'Smartwatches',
  'apple-watch': 'Apple Watch',
  'macbook': 'MacBook',
  'notebook': 'Notebooks',
  'apple-tablette-2': 'Apple',
  'samsumg': 'Samsung',
  'samsung': 'Samsung',
  'crosscoll': 'Crosscall',
  'crosscall': 'Crosscall',
  'emporia': 'Emporia',
  'hmd': 'HMD',
  'honor': 'Honor',
  'huawei': 'Huawei',
  'motorola': 'Motorola',
  'oneplus': 'OnePlus',
  'oppo': 'Oppo',
  'tcl': 'TCL',
  'vivo': 'Vivo',
  'xiaomi': 'Xiaomi',
  'bois-de-chauffage': 'Brennholz',
};

const CATEGORY_NAME_DE_BY_KEY: Record<string, string> = {
  'ordinateur portable': 'Laptops & Notebooks',
  'ordinateurs portables': 'Laptops & Notebooks',
  'smartwatches & montres de sport': 'Smartwatches & Sportuhren',
  'montres connectées & sport': 'Smartwatches & Sportuhren',
  'tablette': 'Tablets',
  'tablettes': 'Tablets',
  'smartphone gaming': 'Gaming-Smartphones',
  'bois de chauffage': 'Brennholz',
  'apple': 'Apple',
  'samsumg': 'Samsung',
  'samsung': 'Samsung',
  'crosscoll': 'Crosscall',
  'crosscall': 'Crosscall',
  'huawei': 'Huawei',
  'xiaomi': 'Xiaomi',
  'motorola': 'Motorola',
  'honor': 'Honor',
  'vivo': 'Vivo',
  'emporia': 'Emporia',
  'oneplus': 'OnePlus',
  'oppo': 'Oppo',
  'tcl': 'TCL',
  'hmd': 'HMD',
};

const BRAND_NORMALIZATION_FR: Record<string, string> = {
  'samsumg': 'Samsung',
  'crosscoll': 'Crosscall',
  'apple': 'Apple',
  'samsung': 'Samsung',
  'huawei': 'Huawei',
  'xiaomi': 'Xiaomi',
  'motorola': 'Motorola',
  'honor': 'Honor',
  'vivo': 'Vivo',
  'crosscall': 'Crosscall',
  'emporia': 'Emporia',
  'oneplus': 'OnePlus',
  'oppo': 'Oppo',
};

export function localizeCategoryName(
  name: string,
  slug?: string | null,
  locale?: string
): string {
  const clean = decodeHtmlEntities(name || '').trim();
  if (!clean) return '';

  const slugKey = (slug || '').trim().toLowerCase();
  const nameKey = clean.toLowerCase();

  if (isGerman(locale)) {
    if (slugKey && CATEGORY_NAME_DE_BY_SLUG[slugKey]) {
      return CATEGORY_NAME_DE_BY_SLUG[slugKey];
    }
    if (CATEGORY_NAME_DE_BY_KEY[nameKey]) {
      return CATEGORY_NAME_DE_BY_KEY[nameKey];
    }
    return clean;
  }

  return BRAND_NORMALIZATION_FR[nameKey] || clean;
}

const ATTRIBUTE_NAME_DE: Record<string, string> = {
  'couleur': 'Farbe',
  'couleurs': 'Farben',
  'couleur du produit': 'Produktfarbe',
  'couleur du bracelet': 'Armbandfarbe',
  'stockage': 'Speicher',
  'capacité': 'Kapazität',
  'capacité de stockage': 'Speicherkapazität',
  'taille': 'Größe',
  'taille du bracelet': 'Armbandgröße',
  'mémoire': 'Speicher',
  'mémoire vive': 'Arbeitsspeicher',
  'modèle': 'Modell',
  'état': 'Zustand',
  'connectivité': 'Konnektivität',
  'version': 'Version',
  'langue': 'Sprache',
};

export function localizeAttributeName(name: string, locale?: string): string {
  const clean = decodeHtmlEntities(name || '').trim();
  if (!clean || !isGerman(locale)) return clean;
  return ATTRIBUTE_NAME_DE[normalizeLookup(clean)] || clean;
}

const ATTRIBUTE_VALUE_DE: Record<string, string> = {
  'rose': 'Rosa',
  'noir': 'Schwarz',
  'bleu': 'Blau',
  'violet': 'Violett',
  'titane': 'Titan',
  'vert': 'Grün',
  'blanc': 'Weiß',
  'gris': 'Grau',
  'jaune': 'Gelb',
  'argent': 'Silber',
  'turquoise': 'Türkis',
  'orange': 'Orange',
  'rouge': 'Rot',
  'black': 'Schwarz',
  'white': 'Weiß',
  'silver': 'Silber',
  'gold': 'Gold',
  'or': 'Gold',
  'dawn gold': 'Morgengold',
  "or de l'aube": 'Morgengold',
  'or rose': 'Roségold',
  'gris titane': 'Titan Grau',
  'bleu titane': 'Titan Blau',
  'noir titane': 'Titan Schwarz',
  'argent titane': 'Titan Silber',
  'titane blanc': 'Titan Weiß',
  'titane naturel': 'Titan Natur',
  'titane sable': 'Titan Sand',
  'titane bleu glacé': 'Titan Eisblau',
  'noir de jais titane': 'Titan Tiefschwarz',
  'argent ombré': 'Silber Schatten',
  'bleu nuit': 'Mitternachtsblau',
  'noir de minuit': 'Mitternachtsschwarz',
  'bleu marée': 'Gezeitenblau',
  'bleu intense': 'Tiefblau',
  'bleu glacial': 'Eisblau',
  'rouge corail': 'Korallenrot',
  'gris lunaire': 'Mondgrau',
  'gris spatial': 'Space Grau',
  'gris sidéral': 'Space Grau',
  'blanc ivoire': 'Elfenbeinweiß',
  'brun rougeâtre': 'Rotbraun',
  'orange cosmique': 'Kosmisch Orange',
  'vert sauge': 'Salbeigrün',
  'vert menthe': 'Minzgrün',
  'gris ardoise': 'Schiefergrau',
  'oui': 'Ja',
  'non': 'Nein',
};

export function localizeAttributeValue(value: string, locale?: string): string {
  const clean = decodeHtmlEntities(String(value ?? '')).trim();
  if (!clean || !isGerman(locale)) return clean;

  const exact = ATTRIBUTE_VALUE_DE[normalizeLookup(clean)];
  if (exact) return exact;

  return clean
    .replace(/\b(\d+)\s*Go\b/gi, '$1 GB')
    .replace(/\b(\d+)\s*To\b/gi, '$1 TB')
    .replace(/\b(\d+)\s*Mo\b/gi, '$1 MB');
}

const TITLE_PHRASES_DE: Array<[RegExp, string]> = [
  [/\bOrdinateurs?\s+portables?\b/gi, 'Laptop'],
  [/\bMontres?\s+connect[ée]es?\b/gi, 'Smartwatch'],
  [/\bMontres?\s+de\s+sport\b/gi, 'Sportuhr'],
  [/\bSmartphone\s+pliable\b/gi, 'Faltbares Smartphone'],
  [/\bT[ée]l[ée]phone\s+reconditionn[ée]\b/gi, 'Generalüberholtes Smartphone'],
  [/\bavec\s+bouton\s+panique\b/gi, 'mit Notruftaste'],
  [/\bavec\s+station\s+de\s+charge\b/gi, 'mit Ladestation'],
  [/\b[ée]cran\s+tactile\b/gi, 'Touchscreen'],
  [/\bacier\s+inoxydable\b/gi, 'Edelstahl'],
  [/\brouge\s+corail\b/gi, 'Korallenrot'],
  [/\bbleu\s+glacial\b/gi, 'Eisblau'],
  [/\bbleu\s+nuit\b/gi, 'Mitternachtsblau'],
  [/\bbleu\s+mar[ée]e\b/gi, 'Gezeitenblau'],
  [/\bbleu\s+intense\b/gi, 'Tiefblau'],
  [/\bnoir\s+de\s+minuit\b/gi, 'Mitternachtsschwarz'],
  [/\bnoir\s+de\s+jais\s+titane\b/gi, 'Titan Tiefschwarz'],
  [/\bnoir\s+de\s+jais\b/gi, 'Tiefschwarz'],
  [/\btitane\s+bleu\s+glac[ée]\b/gi, 'Titan Eisblau'],
  [/\btitane\s+naturel\b/gi, 'Titan Natur'],
  [/\btitane\s+sable\b/gi, 'Titan Sand'],
  [/\btitane\s+blanc\b/gi, 'Titan Weiß'],
  [/\bgris\s+titane\b/gi, 'Titan Grau'],
  [/\bbleu\s+titane\b/gi, 'Titan Blau'],
  [/\bnoir\s+titane\b/gi, 'Titan Schwarz'],
  [/\bargent\s+titane\b/gi, 'Titan Silber'],
  [/\bgris\s+sid[ée]ral\b/gi, 'Space Grau'],
  [/\bgris\s+spatial\b/gi, 'Space Grau'],
  [/\bgris\s+lunaire\b/gi, 'Mondgrau'],
  [/\bargent\s+ombr[ée]\b/gi, 'Silber Schatten'],
  [/\bblanc\s+ivoire\b/gi, 'Elfenbeinweiß'],
  [/\bbrun\s+rouge[âa]tre\b/gi, 'Rotbraun'],
  [/\borange\s+cosmique\b/gi, 'Kosmisch Orange'],
  [/\bor\s+de\s+l['’]aube\b/gi, 'Morgengold'],
  [/\bor\s+rose\b/gi, 'Roségold'],
  [/\bdouble\s+sim\b/gi, 'Dual-SIM'],
  [/\btablette\b/gi, 'Tablet'],
  [/\breconditionn[ée]e?\b/gi, 'Generalüberholt'],
  [/\bbo[îi]tier\b/gi, 'Gehäuse'],
  [/\bbracelet\b/gi, 'Armband'],
  [/\bcouleur\b/gi, 'Farbe'],
  [/\bsuisse\b/gi, 'Schweiz'],
  [/\bnoir\b/gi, 'Schwarz'],
  [/\bblanc\b/gi, 'Weiß'],
  [/\bargent\b/gi, 'Silber'],
  [/\bbleu\b/gi, 'Blau'],
  [/\bvert\b/gi, 'Grün'],
  [/\brouge\b/gi, 'Rot'],
  [/\bjaune\b/gi, 'Gelb'],
  [/\bgris\b/gi, 'Grau'],
  [/\btitane\b/gi, 'Titan'],
  [/\b(\d+(?:[.,]\d+)?)\s*Go\b/g, '$1 GB'],
  [/\b(\d+(?:[.,]\d+)?)\s*To\b/g, '$1 TB'],
  [/\b(\d+(?:[.,]\d+)?)\s*Mo\b/g, '$1 MB'],
];

export function localizeProductTitle(title: string, locale?: string): string {
  const decoded = decodeHtmlEntities(title || '');
  if (!decoded || !isGerman(locale)) return decoded;

  let result = decoded;
  for (const [pattern, replacement] of TITLE_PHRASES_DE) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

const EXACT_SPEC_DE: Record<string, string> = {
  'oui': 'Ja',
  'non': 'Nein',
  'non disponible': 'Nicht verfügbar',
  'caractéristique': 'Merkmal',
  'caractéristiques': 'Eigenschaften',
  'diamètre du boîtier': 'Gehäusedurchmesser',
  'couleur du produit': 'Produktfarbe',
  'couleur exacte': 'Genaue Farbe',
  'coleur exacte': 'Genaue Farbe',
  'couleur': 'Farbe',
  'couleurs': 'Farben',
  'couleurs disponibles': 'Verfügbare Farben',
  'couleur du bracelet': 'Armbandfarbe',
  'étanche': 'Wasserdicht',
  'étanchéité': 'Wasserdichtigkeit',
  "imperméable plus d'informations": 'Wasserdicht (weitere Infos)',
  'écran tactile': 'Touchscreen',
  'détails': 'Details',
  'détail': 'Detail',
  'fonctions de communication': 'Kommunikationsfunktionen',
  'fonctions d\'analyse': 'Analysefunktionen',
  'taille du bracelet': 'Armbandgröße',
  'garantie': 'Garantie',
  'cardiofréquencemètre': 'Herzfrequenzmesser',
  'bracelet échangeable': 'Wechselbares Armband',
  'bracelet interchangeable': 'Wechselbares Armband',
  'matériau du bracelet': 'Armbandmaterial',
  'matériau du boîtier': 'Gehäusematerial',
  'mode de mesure': 'Messmodus',
  'modes de mesure': 'Messmodi',
  "indicateur d'heure": 'Zeitanzeige',
  'nombre de cœurs du processeur': 'Anzahl der Prozessorkerne',
  'nombre de cœurs cpu': 'Anzahl CPU-Kerne',
  'mesure de distance': 'Distanzmessung',
  'système': 'System',
  "système d'exploitation": 'Betriebssystem',
  'système opérateur': 'Betriebssystem',
  "version du système d'exploitation": 'Betriebssystem-Version',
  "résolution de l'écran": 'Bildschirmauflösung',
  'résolution': 'Auflösung',
  "type d'écran": 'Display-Typ',
  "technologie d'écran": 'Display-Technologie',
  'technologie décran': 'Display-Technologie',
  "caractéristiques de l'écran": 'Display-Eigenschaften',
  'capacité ssd': 'SSD-Kapazität',
  'compatibilité': 'Kompatibilität',
  "dimension de l'écran": 'Bildschirmgröße',
  "taille de l'écran": 'Bildschirmgröße',
  "taille de l'écran (pouces)": 'Bildschirmgröße (Zoll)',
  'analyse du sommeil': 'Schlafanalyse',
  "analyse d'activité": 'Aktivitätsanalyse',
  'carte graphique': 'Grafikkarte',
  'charge rapide': 'Schnellladen',
  'charge filaire': 'Kabelgebundenes Laden',
  'charge sans fil': 'Kabelloses Laden',
  'chargement sans fil': 'Kabelloses Laden',
  'charge inversée': 'Reverse Charging',
  'chargeur inclus': 'Ladegerät enthalten',
  'compatible usb pd': 'USB-PD-kompatibel',
  'puissance de charge minimale': 'Minimale Ladeleistung',
  'puissance de charge maximale': 'Maximale Ladeleistung',
  'capacité de stockage': 'Speicherkapazität',
  'capacité de mémoire': 'Speicherkapazität',
  'capacité': 'Kapazität',
  'stockage interne (rom)': 'Interner Speicher (ROM)',
  'stockage (rom)': 'Speicher (ROM)',
  'mémoire extensible': 'Erweiterbarer Speicher',
  'extension de mémoire maximale': 'Maximale Speichererweiterung',
  'mémoire vive (ram)': 'Arbeitsspeicher (RAM)',
  'mémoire vive': 'Arbeitsspeicher (RAM)',
  'mémoire ram': 'Arbeitsspeicher (RAM)',
  'mémoire': 'Speicher',
  'bélier': 'Arbeitsspeicher (RAM)',
  'marque': 'Marke',
  'marque du processeur': 'Prozessor-Marke',
  'fabricant': 'Hersteller',
  'capacité de la batterie': 'Akkukapazität',
  'autonomie de la batterie': 'Akkulaufzeit',
  'vie de la batterie': 'Akkulaufzeit',
  'batterie': 'Akku',
  'type de processeur': 'Prozessortyp',
  'fréquence du processeur': 'Prozessorfrequenz',
  "fréquence d'horloge du processeur": 'Prozessortaktfrequenz',
  'processeur mobile': 'Mobilprozessor',
  'détails du processeur': 'Prozessordetails',
  'processeur': 'Prozessor',
  'calorimètre': 'Kalorienzähler',
  'pédomètre': 'Schrittzähler',
  'connexion sans fil': 'Drahtlose Verbindung',
  'communications sans fil': 'Drahtlose Kommunikation',
  'connectivité': 'Konnektivität',
  'connexions': 'Anschlüsse',
  'connexions filaires': 'Kabelanschlüsse',
  'ports usb': 'USB-Anschlüsse',
  'normes': 'Standards',
  'fonctionnalités': 'Funktionen',
  'fonctionnalités ia': 'KI-Funktionen',
  'double sim': 'Dual-SIM',
  'type de carte sim': 'SIM-Kartentyp',
  'carte sim': 'SIM-Karte',
  'cartes sim': 'SIM-Karten',
  'hauteur en mm': 'Höhe in mm',
  'largeur en mm': 'Breite in mm',
  'profondeur en mm': 'Tiefe in mm',
  'hauteur': 'Höhe',
  'largeur': 'Breite',
  'profondeur': 'Tiefe',
  'prise casque': 'Kopfhöreranschluss',
  'dimensions': 'Abmessungen',
  'norme de communication mobile': 'Mobilfunkstandard',
  'norme de téléphonie mobile': 'Mobilfunkstandard',
  'réseau': 'Netzwerk',
  'réseaux': 'Netzwerke',
  'bandes prises en charge': 'Unterstützte Frequenzbänder',
  "numéro d'article": 'Artikelnummer',
  "numèro d'article": 'Artikelnummer',
  "numéro d'article alternatif": 'Alternative Artikelnummer',
  "numèro d'article alternatif": 'Alternative Artikelnummer',
  'résolution de la caméra': 'Kameraauflösung',
  'résolution de la caméra frontale': 'Frontkamera-Auflösung',
  'résolution photo': 'Fotoauflösung',
  'résolution vidéo': 'Videoauflösung',
  'appareil photo': 'Kamera',
  'appareil photo avant': 'Frontkamera',
  'appareil photo arrière': 'Rückkamera',
  'caméra principale': 'Hauptkamera',
  'caméra': 'Kamera',
  'numéro de caméra arrière': 'Anzahl Rückkameras',
  'poids grammes': 'Gewicht in Gramm',
  'poids du produit': 'Produktgewicht',
  'poids': 'Gewicht',
  'catégorie': 'Kategorie',
  'écran': 'Bildschirm',
  'modèle': 'Modell',
  'nom du modèle': 'Modellname',
  'modèle de téléphone': 'Telefonmodell',
  'nom': 'Name',
  'général': 'ALLGEMEIN',
  'état': 'Zustand',
  'neuf': 'Neu',
  'double': 'Dual',
  'tripler': 'Triple',
  'androïde': 'Android',
  'date de sortie': 'Erscheinungsdatum',
  'date de parution': 'Erscheinungsdatum',
  'contenu de la boîte': 'Lieferumfang',
  'contenu de la livraison': 'Lieferumfang',
  'accessoires fournis': 'Mitgeliefertes Zubehör',
  'débloqué (compatible tous opérateurs)': 'Ohne SIM-Lock (für alle Anbieter)',
  'wi-fi uniquement': 'Nur WLAN',
  'langues': 'Sprachen',
  'langues disponibles': 'Verfügbare Sprachen',
  'vidéo': 'Video',
  'capteurs': 'Sensoren',
  'taux de rafraîchissement': 'Bildwiederholrate',
  'classe énergétique': 'Energieeffizienzklasse',
  'type de déverrouillage': 'Entsperrungsmethode',
  'origine de fabrication': 'Herstellungsland',
  'pays de fabrication': 'Herstellungsland',
  'disponibilité des pièces détachées': 'Ersatzteilverfügbarkeit',
  'valeur de rayonnement': 'SAR-Wert',
  'indice das tronc': 'SAR-Wert Körper',
  'indice das tête': 'SAR-Wert Kopf',
  'indice das membre': 'SAR-Wert Gliedmaßen',
  'téléphone reconditionné': 'Generalüberholtes Smartphone',
  'gamme téléphonie': 'Smartphone-Serie',
  'accès à internet': 'Internetzugang',
  'usage téléphone portable': 'Handy-Nutzung',
  'expérience multimédia immersive': 'Immersives Multimedia-Erlebnis',
  'spécifications supplémentaires': 'Weitere Spezifikationen',
  'informations supplémentaires': 'Zusätzliche Informationen',
  'valeur': 'Wert',
  'relation': 'Verbindungen',
  'relations': 'Verbindungen',
  'amoled dynamique': 'Dynamic AMOLED',
  ...ATTRIBUTE_VALUE_DE,
};

const TEXT_REPLACEMENTS_DE: Array<[RegExp, string]> = [
  [/Cette version est une version CN avec un ROM global\s*,?\s*supporte les services mobiles Google et le Google Play Store\s*,?\s*avec mises à jour OTA\.?/gi, 'Bei dieser Version handelt es sich um eine CN-Version mit Global-ROM, die Google Mobile Services und den Google Play Store inklusive OTA-Updates unterstützt.'],
  [/Spécifications supplémentaires/gi, 'Weitere Spezifikationen'],
  [/Informations supplémentaires\s*:?/gi, 'Zusätzliche Informationen:'],
  [/24 mois \(2 années\)/gi, '24 Monate (2 Jahre)'],
  [/24 mois \(2 ans\)/gi, '24 Monate (2 Jahre)'],
  [/(\d+)\s*mois/gi, '$1 Monate'],
  [/(\d+)\s*ans?\b/gi, '$1 Jahre'],
  [/(\d+)\s*années\b/gi, '$1 Jahre'],
  [/(\d+)\s*cœurs\b/gi, '$1 Kerne'],
  [/(\d+)\s*heures\b/gi, '$1 Stunden'],
  [/(\d+)\s*grammes\b/gi, '$1 Gramm'],
  [/\b(\d+(?:[.,]\d+)?)\s*Go\b/g, '$1 GB'],
  [/\b(\d+(?:[.,]\d+)?)\s*To\b/g, '$1 TB'],
  [/\b(\d+(?:[.,]\d+)?)\s*Mo\b/g, '$1 MB'],
  [/Jusqu['’]à\s+/gi, 'Bis zu '],
  [/\bjanvier\b/gi, 'Januar'],
  [/\bfévrier\b/gi, 'Februar'],
  [/\bmars\b/gi, 'März'],
  [/\bavril\b/gi, 'April'],
  [/\bmai\b/gi, 'Mai'],
  [/\bjuin\b/gi, 'Juni'],
  [/\bjuillet\b/gi, 'Juli'],
  [/\baoût\b/gi, 'August'],
  [/\bseptembre\b/gi, 'September'],
  [/\boctobre\b/gi, 'Oktober'],
  [/\bnovembre\b/gi, 'November'],
  [/\bdécembre\b/gi, 'Dezember'],
  [/\bTechnologie d['’]écran\b/gi, 'Display-Technologie'],
  [/\bLargeur en mm\b/gi, 'Breite in mm'],
  [/\bHauteur en mm\b/gi, 'Höhe in mm'],
  [/\bProfondeur en mm\b/gi, 'Tiefe in mm'],
  [/\bCharge rapide\b/gi, 'Schnellladen'],
  [/\bCouleur exacte\b/gi, 'Genaue Farbe'],
  [/\bPoids grammes\b/gi, 'Gewicht in Gramm'],
  [/\bPrise casque\b/gi, 'Kopfhöreranschluss'],
  [/\bNuméro de caméra arrière\b/gi, 'Anzahl Rückkameras'],
  [/\bDate de sortie\b/gi, 'Erscheinungsdatum'],
  [/\bCapacité de stockage\b/gi, 'Speicherkapazität'],
  [/\bCapacité de la batterie\b/gi, 'Akkukapazität'],
  [/\bSystème d['’]exploitation\b/gi, 'Betriebssystem'],
  [/\bDiamètre du boîtier\b/gi, 'Gehäusedurchmesser'],
];

function translateTextChunkToGerman(chunk: string): string {
  const decoded = decodeHtmlEntities(chunk);
  if (!decoded.trim()) return chunk;

  const leadingWs = decoded.match(/^\s*/)?.[0] || '';
  const trailingWs = decoded.match(/\s*$/)?.[0] || '';
  const core = decoded.trim();
  const lookupKey = normalizeLookup(core);

  // 1. Exact spec cell or label match
  if (EXACT_SPEC_DE[lookupKey]) {
    return `${leadingWs}${EXACT_SPEC_DE[lookupKey]}${trailingWs}`;
  }

  // 2. Mixed "Oui (...)" e.g. "Oui (Calorimètre, Pédomètre, Analyse du sommeil)"
  const parenMatch = core.match(/^(Oui|Non)\s*\((.+)\)$/i);
  if (parenMatch) {
    const prefix = parenMatch[1].toLowerCase() === 'oui' ? 'Ja' : 'Nein';
    const innerParts = parenMatch[2].split(',').map((part) => {
      const pKey = normalizeLookup(part);
      return EXACT_SPEC_DE[pKey] || translateTextChunkToGerman(part.trim());
    });
    return `${leadingWs}${prefix} (${innerParts.join(', ')})${trailingWs}`;
  }

  // 3. Phrase / regex translations
  let translated = core;
  for (const [pattern, replacement] of TEXT_REPLACEMENTS_DE) {
    translated = translated.replace(pattern, replacement);
  }

  // Translate standalone Title-like segments or trailing Oui/Non in inline spec lines ("Charge rapide Oui")
  translated = translated
    .replace(/\s+\bOui\b$/i, ' Ja')
    .replace(/\s+\bNon\b$/i, ' Nein');

  // Apply product color/term rules to inline spec values (e.g. "Genaue Farbe Rouge corail" -> "Genaue Farbe Korallenrot")
  for (const [pattern, replacement] of TITLE_PHRASES_DE) {
    translated = translated.replace(pattern, replacement);
  }

  return `${leadingWs}${translated}${trailingWs}`;
}

export function localizeProductHtml(
  html: string | null | undefined,
  locale?: string
): string | null {
  if (!html) return html ?? null;
  if (!isGerman(locale)) return html;

  const parts = html.split(/(<[^>]+>)/g);
  return parts
    .map((part) => {
      if (!part || part.startsWith('<')) return part;
      return translateTextChunkToGerman(part);
    })
    .join('');
}

export function localizeProduct<T extends Record<string, any>>(
  product: T,
  locale?: string
): T {
  if (!product) return product;

  const localizedTitle = product.title
    ? localizeProductTitle(product.title, locale)
    : product.title;

  const localizedCategories = Array.isArray(product.categories)
    ? product.categories.map((cat: any) => ({
        ...cat,
        name: localizeCategoryName(cat.name, cat.slug, locale),
      }))
    : product.categories;

  if (!isGerman(locale)) {
    return {
      ...product,
      title: localizedTitle,
      categories: localizedCategories,
    };
  }

  const localizedAttributes = Array.isArray(product.attributes)
    ? product.attributes.map((attr: any) => ({
        ...attr,
        name: localizeAttributeName(attr?.name || '', locale),
        options: Array.isArray(attr?.options)
          ? attr.options.map((opt: any) => localizeAttributeValue(String(opt), locale))
          : attr?.options,
      }))
    : product.attributes;

  const localizedVariations = Array.isArray(product.variations)
    ? product.variations.map((v: any) => {
        const nextAttrs: Record<string, string> = {};
        if (v?.attributes && typeof v.attributes === 'object') {
          for (const [k, val] of Object.entries(v.attributes)) {
            nextAttrs[localizeAttributeName(k, locale)] = localizeAttributeValue(
              String(val),
              locale
            );
          }
        }
        return {
          ...v,
          attributes: v?.attributes ? nextAttrs : v?.attributes,
        };
      })
    : product.variations;

  const localizedForceSales = Array.isArray(product.Product_ForceSales_A)
    ? product.Product_ForceSales_A.map((fs: any) => ({
        ...fs,
        title: fs?.title ? localizeProductTitle(fs.title, locale) : fs?.title,
      }))
    : product.Product_ForceSales_A;

  const localizedForceSalesLower = Array.isArray(product.forceSales)
    ? product.forceSales.map((fs: any) => ({
        ...fs,
        title: fs?.title ? localizeProductTitle(fs.title, locale) : fs?.title,
      }))
    : product.forceSales;

  const localizedSaleTogether = Array.isArray(product.Product_SaleTogether_A)
    ? product.Product_SaleTogether_A.map((st: any) => ({
        ...st,
        title: st?.title ? localizeProductTitle(st.title, locale) : st?.title,
      }))
    : product.Product_SaleTogether_A;

  const localizedSaleTogetherLower = Array.isArray(product.saleTogether)
    ? product.saleTogether.map((st: any) => ({
        ...st,
        title: st?.title ? localizeProductTitle(st.title, locale) : st?.title,
      }))
    : product.saleTogether;

  return {
    ...product,
    title: localizedTitle,
    shortDescription:
      product.shortDescription !== undefined
        ? localizeProductHtml(product.shortDescription, locale)
        : product.shortDescription,
    description:
      product.description !== undefined
        ? localizeProductHtml(product.description, locale)
        : product.description,
    categories: localizedCategories,
    attributes: localizedAttributes,
    variations: localizedVariations,
    ...(product.Product_ForceSales_A !== undefined && {
      Product_ForceSales_A: localizedForceSales,
    }),
    ...(product.forceSales !== undefined && { forceSales: localizedForceSalesLower }),
    ...(product.Product_SaleTogether_A !== undefined && {
      Product_SaleTogether_A: localizedSaleTogether,
    }),
    ...(product.saleTogether !== undefined && {
      saleTogether: localizedSaleTogetherLower,
    }),
  };
}

const NAV_LABEL_DE_BY_URL: Record<string, string> = {
  '/': 'Startseite',
  '/shop': 'Shop',
  '/politique-de-retour-et-remboursement': 'Rückgabe & Erstattung',
  '/politique-dexpedition': 'Versand',
  '/contact': 'Kontakt',
  '/order-tracking': 'Bestellung verfolgen',
  '/account': 'Mein Konto',
  '/account/orders': 'Meine Bestellungen',
  '/ordes': 'Meine Bestellungen',
  '/cart': 'Warenkorb',
  '/checkout': 'Kasse',
  '/wishlist': 'Wunschliste',
  '/conditions-generales-de-vente-cgv': 'AGB',
  '/mentions-legales': 'Impressum',
  '/a-propos-de-nous': 'Über uns',
  '/politique-de-facturation': 'Rechnungsstellung',
  '/politique-de-confidentialite': 'Datenschutz',
  '/politique-de-garantie': 'Garantie',
  '/politique-de-cookies': 'Cookie-Richtlinie',
};

const NAV_LABEL_DE_BY_KEY: Record<string, string> = {
  'accueil': 'Startseite',
  'boutique': 'Shop',
  'retour & remboursement': 'Rückgabe & Erstattung',
  'retour et remboursement': 'Rückgabe & Erstattung',
  'expédition': 'Versand',
  'contact': 'Kontakt',
  'suivre ma commande': 'Bestellung verfolgen',
  'clients': 'Kundenbereich',
  'mes commandes': 'Meine Bestellungen',
  'panier': 'Warenkorb',
  'checkout': 'Kasse',
  'mon compte': 'Mein Konto',
  'liste de favoris': 'Wunschliste',
  "liste d'envies": 'Wunschliste',
  'liens légaux': 'Rechtliches',
  'cgv': 'AGB',
  'mentions légales': 'Impressum',
  'a propos de nous': 'Über uns',
  'à propos de nous': 'Über uns',
  'politique de facturation': 'Rechnungsstellung',
  'politique de confidentialité': 'Datenschutz',
  'nos catégories': 'Unsere Kategorien',
  'smartphones': 'Smartphones',
  'ordinateurs portables': 'Laptops & Notebooks',
  'tablettes': 'Tablets',
  'smartwatches': 'Smartwatches',
  'contact us': 'Kontakt',
  'account': 'Konto',
};

export function localizeNavLabel(label: string, url?: string, locale?: string): string {
  const clean = decodeHtmlEntities(label || '').trim();
  if (!isGerman(locale)) return clean;

  const urlKey = (url || '').trim().toLowerCase();
  const labelKey = normalizeLookup(clean);

  if (NAV_LABEL_DE_BY_KEY[labelKey]) {
    return NAV_LABEL_DE_BY_KEY[labelKey];
  }
  if (urlKey && NAV_LABEL_DE_BY_URL[urlKey]) {
    return NAV_LABEL_DE_BY_URL[urlKey];
  }
  return clean;
}

export function normalizeStoreUrl(url: string): string {
  const clean = (url || '').trim();
  if (clean === '/ordes') return '/account/orders';
  if (clean === '/categorie-produit/smartwatches-sportuhren/smartwatches') {
    return '/smartwatches-montres-de-sport';
  }
  if (clean === '/categorie-produit/tablette') {
    return '/tablette-2';
  }
  if (clean.startsWith('/categorie-produit/')) {
    return clean.replace('/categorie-produit/', '/');
  }
  if (clean.startsWith('/product-category/')) {
    return clean.replace('/product-category/', '/');
  }
  if (clean.startsWith('/produto/')) {
    return clean.replace('/produto/', '/produit/');
  }
  return clean;
}

export function localizeFooterColumn(
  col: { title: string; links: Array<{ label: string; url: string }> },
  locale?: string
): { title: string; links: Array<{ label: string; url: string }> } {
  return {
    title: localizeNavLabel(col.title, undefined, locale),
    links: (col.links || []).map((link) => {
      const normalizedUrl = normalizeStoreUrl(link.url);
      return {
        url: normalizedUrl,
        label: localizeNavLabel(link.label, normalizedUrl, locale),
      };
    }),
  };
}

export function localizeStorefrontSetting(
  key: string,
  value: string | undefined,
  locale?: string
): string {
  const clean = (value || '').trim();
  if (!clean || !isGerman(locale)) return clean;

  if (key === 'HEADER_ANNOUNCEMENT') {
    if (/20 CHF|NOE2728KP/i.test(clean)) {
      return '20 CHF Rabatt auf Ihren ersten Einkauf mit dem Code NOE2728KP';
    }
    if (/Livraison rapide/i.test(clean)) {
      return 'Schnelle und versicherte Lieferung in der Schweiz und in Europa';
    }
  }

  if (key === 'SEARCH_PLACEHOLDER') {
    if (/Rechercher un produit/i.test(clean)) {
      return 'Produkt suchen...';
    }
  }

  if (key === 'FOOTER_DESCRIPTION') {
    if (/satisfaction client est notre priorité|Wälti-Computer|boutique suisse dédiée/i.test(clean)) {
      return 'Bei WÄLTI SHOP steht Ihre Zufriedenheit an erster Stelle. Wir bieten hochwertige Smartphones, Smartwatches, Laptops und Tablets führender Marken mit schneller Lieferung und erstklassigem Kundenservice.';
    }
  }

  if (key === 'FOOTER_NEWSLETTER_TEXT') {
    if (/Inscrivez[- ]vous|newsletter/i.test(clean)) {
      return 'Abonnieren Sie unseren Newsletter für exklusive Angebote und bleiben Sie über aktuelle Aktionen und Gutscheine informiert.';
    }
  }

  if (key === 'FOOTER_COPYRIGHT') {
    return clean
      .replace(/Tous droits réservés\.?/gi, 'Alle Rechte vorbehalten.')
      .replace(/Todos os direitos reservados\.?/gi, 'Alle Rechte vorbehalten.');
  }

  return clean;
}

const PAGE_TITLE_DE_BY_SLUG: Record<string, string> = {
  'politique-dexpedition': 'Versandrichtlinie',
  'politique-de-retour-et-remboursement': 'Rückgabe- und Erstattungsrichtlinie',
  'conditions-generales-de-vente-cgv': 'Allgemeine Geschäftsbedingungen (AGB)',
  'politique-de-confidentialite': 'Datenschutzrichtlinie',
  'mentions-legales': 'Impressum & Rechtliche Hinweise',
  'politique-de-garantie': 'Garantierichtlinie',
  'politique-de-facturation': 'Rechnungsstellungsrichtlinie',
  'politique-de-responsabilite': 'Haftungsrichtlinie',
  'politique-de-cookies': 'Cookie-Richtlinie',
  'a-propos-de-nous': 'Über uns',
};

export function localizePageTitle(slug: string, title: string, locale?: string): string {
  const clean = decodeHtmlEntities(title || '');
  if (!isGerman(locale)) return clean;
  return PAGE_TITLE_DE_BY_SLUG[slug] || clean;
}

const ARTICLE_DE_BY_SLUG: Record<
  string,
  { title: string; excerpt: string; category: string }
> = {
  'lavenir-des-technologies-mobiles-tendances-2025-pour-les-smartphones-tablettes-et-montres-connectees': {
    title: 'Die Zukunft mobiler Technologien: Trends 2025 für Smartphones, Tablets & Smartwatches',
    excerpt:
      'Smartphones, Tablets und Smartwatches entwickeln sich in beeindruckendem Tempo weiter. Entdecken Sie die wichtigsten Tech-Innovationen und Trends für 2025.',
    category: 'Tech, Innovation & Trends',
  },
  'guide-dachat-comment-bien-choisir-sa-tablette-en-fonction-de-lusage-etudiant-professionnel-famille': {
    title: 'Kaufberatung: Wie wählt man das richtige Tablet (Studium, Beruf, Familie)?',
    excerpt:
      'Tablets sind vielseitige Begleiter zwischen Smartphone und Laptop. So finden Sie genau das richtige Modell für Ihre täglichen Anforderungen.',
    category: 'Tech, Innovation & Trends',
  },
  'les-avantages-dacheter-un-produit-reconditionne-smartphone-tablette-ou-ordinateur-portable': {
    title: 'Die Vorteile eines generalüberholten Produkts: Smartphone, Tablet oder Laptop',
    excerpt:
      'Geprüfte Refurbished-Geräte bieten Top-Qualität zum fairen Preis und schonen die Umwelt. Erfahren Sie, worauf Sie beim Kauf achten sollten.',
    category: 'Tech, Innovation & Trends',
  },
  'les-meilleures-marques-de-smartphones-en-2025-huawei-samsung-xiaomi-apple-et-plus': {
    title: 'Die besten Smartphone-Marken 2025: Huawei, Samsung, Xiaomi, Apple und mehr',
    excerpt:
      'Der Smartphone-Markt entwickelt sich rasant. Ein Überblick über die führenden Hersteller und ihre Stärken für jedes Budget.',
    category: 'Tech, Innovation & Trends',
  },
  'comparatif-detaille-des-smartphones-2025-quel-modele-choisir-entre-huawei-samsung-xiaomi-et-apple': {
    title: 'Detaillierter Smartphone-Vergleich 2025 – Huawei, Samsung, Xiaomi oder Apple?',
    excerpt:
      'Kamera, Akku, Display und Leistung im direkten Vergleich: So treffen Sie die beste Wahl unter den Top-Modellen 2025.',
    category: 'Tech, Innovation & Trends',
  },
};

export function localizeArticle<
  T extends { title: string; slug: string; excerpt?: string | null; category?: string | null }
>(article: T, locale?: string): T {
  const cleanTitle = decodeHtmlEntities(article.title);
  const cleanExcerpt = article.excerpt ? decodeHtmlEntities(article.excerpt) : article.excerpt;
  const cleanCategory = article.category ? decodeHtmlEntities(article.category) : article.category;

  if (!isGerman(locale)) {
    return {
      ...article,
      title: cleanTitle,
      excerpt: cleanExcerpt,
      category: cleanCategory,
    };
  }

  const deEntry = ARTICLE_DE_BY_SLUG[article.slug];
  return {
    ...article,
    title: deEntry?.title || cleanTitle,
    excerpt: deEntry?.excerpt || cleanExcerpt,
    category:
      deEntry?.category ||
      (cleanCategory && /tech|inovation|tendances/i.test(cleanCategory)
        ? 'Tech, Innovation & Trends'
        : cleanCategory),
  };
}
