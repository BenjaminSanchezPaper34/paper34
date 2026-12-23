export type WebProject = {
  name: string;
  url: string;
  category: string;
  description?: string;
  /** Site pensé pour le téléphone (carte digitale, appli web) : affiché dans un téléphone. */
  device?: "phone";
  /** Montré seulement sur la page Menu digital, pas dans les réalisations de sites. */
  menuOnly?: boolean;
  /**
   * Petit tuto montré à côté du téléphone, sur ordinateur, quand le site s'ouvre en surimpression.
   * y : hauteur visée (en % de la hauteur de l'écran), x : où la flèche s'arrête, sur l'élément visé
   * (en % de la largeur), mesurés sur le site affiché à 387 x 838. Le site étant d'un autre
   * domaine, les repères sont fixes : à recaler si sa mise en page change beaucoup.
   */
  tour?: { label: string; y: number; x: number }[];
};

// Liste \u00e0 enrichir au fur et \u00e0 mesure que tu me donnes les URLs.
// 3 projets visibles dans tes propri\u00e9t\u00e9s Search Console + commentaire de l'utilisateur.
export const WEB_PROJECTS: WebProject[] = [
  {
    name: "Actah & Associés",
    url: "https://actah-associes.fr",
    category: "Cabinet d'avocats",
    description: "Cabinet d'avocats à Béziers",
  },
  {
    name: "Megakart",
    url: "https://megakart.fr",
    category: "Karting",
    description: "Circuit de karting outdoor à Vias-Plage",
  },
  {
    name: "Chiringuito",
    url: "https://www.chiringuito-vias.fr",
    category: "Plage privée",
    description: "Plage privée",
  },
  {
    name: "Les Délices de Farinette",
    url: "https://www.lesdelicesdefarinette.fr",
    category: "Boulangerie pâtisserie",
    description: "Boulangerie pâtisserie",
  },
  {
    name: "Espace Ongles",
    url: "https://www.espace-ongles.fr/index.html",
    category: "Beauté",
    description: "Institut de prothésie ongulaire",
  },
  {
    name: "O Soleil",
    url: "https://www.osoleil-marseillan.fr",
    category: "Restaurant",
    description: "Restaurant à Marseillan",
  },
  {
    name: "Le Dix9",
    url: "https://www.ledix9.com",
    category: "Restaurant",
    description: "Restaurant gastronomique",
  },
  {
    name: "La Guinguette",
    url: "https://www.guinguette-bessan.fr",
    category: "Restaurant",
    description: "Guinguette à Bessan",
  },
  {
    name: "Infini Mouv",
    url: "https://www.infini-mouv.fr",
    category: "Salle de sport",
    description: "Salle de sport à Agde",
  },
  {
    name: "CEM",
    url: "https://www.cem-expertcomptable.fr",
    category: "Expertise comptable",
    description: "Cabinet d'expertise comptable à Agde et Paris",
  },
  {
    name: "Languedoc Isolation",
    url: "https://languedocisolation.com/index.html",
    category: "Rénovation énergétique",
    description: "Isolation thermique RGE à Béziers",
  },
  {
    name: "Le Galion",
    url: "https://legalion-sanary.fr",
    category: "Carte digitale",
    description: "Menu à consulter sur smartphone via QR code, brasserie à Sanary-sur-Mer",
    device: "phone",
    tour: [
      { label: "Choisissez votre langue", y: 55, x: 21 },
      { label: "Parcourez les catégories", y: 64.6, x: 5 },
      { label: "Faites défiler la carte", y: 85, x: 5 },
    ],
  },
  {
    // Le site complet est listé plus haut ; ici, directement la carte du QR code
    name: "Chiringuito, la carte",
    url: "https://www.chiringuito-vias.fr/carte/",
    category: "Carte digitale",
    description: "Menu à consulter sur smartphone via QR code, restaurant de plage à Vias-Plage",
    device: "phone",
    // Repères mesurés le 15/12/2026 sur la carte affichée à 387 x 838
    tour: [
      { label: "Midi, après-midi ou boissons", y: 23, x: 36 },
      { label: "Parcourez les catégories", y: 30, x: 3 },
      { label: "Faites défiler la carte", y: 68, x: 5 },
    ],
  },
  {
    // Le site complet est listé plus haut ; ici, directement la carte du QR code
    name: "O Soleil, la carte",
    url: "https://www.osoleil-marseillan.fr/carte.html",
    category: "Carte digitale",
    description: "Menu à consulter sur smartphone via QR code, brasserie sur le port de Marseillan",
    device: "phone",
    // Repères mesurés le 15/12/2026 sur la carte affichée à 387 x 838
    tour: [
      { label: "Parcourez les catégories", y: 32, x: 4 },
      { label: "Faites défiler la carte", y: 60, x: 5 },
    ],
  },
  {
    // Référence de carte digitale uniquement (choix de Benjamin, 23/12/2026)
    name: "La Bohème, la carte",
    url: "https://www.laboheme-capdagde.fr",
    category: "Carte digitale",
    description: "Menu à consulter sur smartphone via QR code, plage privée au Cap d'Agde",
    device: "phone",
    menuOnly: true,
    // Repères mesurés le 23/12/2026 sur la page affichée à 387 x 838
    tour: [
      { label: "Ouvrez la carte", y: 53.6, x: 32 },
      { label: "Parcourez les catégories", y: 80, x: 5 },
    ],
  },
];

/**
 * Aper\u00e7u d'une r\u00e9alisation, servi depuis R2.
 *
 * Les captures \u00e9taient g\u00e9n\u00e9r\u00e9es \u00e0 la vol\u00e9e par l'API Microlink : au-del\u00e0
 * de quelques vignettes, le quota gratuit \u00e9tait atteint et les images ne
 * s'affichaient plus chez les visiteurs. Elles sont d\u00e9sormais g\u00e9n\u00e9r\u00e9es
 * une fois (scripts/capture-realisations.mjs) puis h\u00e9berg\u00e9es sur R2.
 */
const R2_PUBLIC = "https://pub-054d5e4ec36144bea38e07a1452fe2b0.r2.dev";

/** Identifiant de fichier d\u00e9riv\u00e9 du nom du projet. */
export function projectSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getScreenshotUrl(nameOrUrl: string): string {
  return `${R2_PUBLIC}/site/realisations/${projectSlug(nameOrUrl)}.jpg`;
}

/** Ancienne g\u00e9n\u00e9ration \u00e0 la vol\u00e9e (conserv\u00e9e pour r\u00e9f\u00e9rence/reg\u00e9n\u00e9ration). */
export function getMicrolinkUrl(url: string): string {
  const encoded = encodeURIComponent(url);
  return `https://api.microlink.io/?url=${encoded}&screenshot=true&meta=false&embed=screenshot.url&type=jpeg&viewport.width=1280&viewport.height=800&waitUntil=networkidle0`;
}
