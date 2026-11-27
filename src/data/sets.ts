import nordDetailEntreeImg from '../assets/images/nord_detail_entree_1795806414419.jpg';
import setAlsaceImg from '../assets/images/set_alsace_1795806415462.jpg';
import setBretagneImg from '../assets/images/set_bretagne_1795806417178.jpg';
import setProvenceImg from '../assets/images/set_provence_1795806422118.jpg';
import setSavoieImg from '../assets/images/set_savoie_1795806420051.jpg';

const BASE = import.meta.env.BASE_URL;
const nordAvantImg = `${BASE}assets/aistudio/Gemini_Generated_Image_402422f8.jpeg`;
const nordJardinImg = `${BASE}assets/aistudio/Gemini_Generated_Image__2__288b60b1.jpeg`;

export type RegionalSetId = 'nord' | 'alsace' | 'bretagne' | 'provence' | 'savoie';

export interface ProductView {
  id: string;
  label: string;
  shortLabel: string;
  type: '3d' | 'image';
  src?: string;
  alt: string;
  caption: string;
}

export interface BrickSet {
  id: RegionalSetId;
  ref: string;
  plaqueText: string;
  region: string;
  title: string;
  subtitle: string;
  price: number;
  pieces: number;
  baseStuds: string;
  dimensions: string;
  age: string;
  difficulty: string;
  description: string;
  highlights: string[];
  thumbnail: string;
  hasInteractive3D: boolean;
  views: ProductView[];
}

export const REGIONAL_SETS: BrickSet[] = [
  {
    id: 'nord',
    ref: 'RÉF. NPC-1997',
    plaqueText: 'NPC-1997 · Nord-Pas-de-Calais',
    region: 'Nord-Pas-de-Calais',
    title: 'Maison en Briques Rouges du Nord',
    subtitle: 'Pavillon de caractère sur sous-sol, cyprès élancés & jardin clos',
    price: 129.9,
    pieces: 1491,
    baseStuds: '32 × 48 tenons',
    dimensions: '38,4 × 25,6 × 18,5 cm',
    age: '18+ Ans',
    difficulty: 'Expert · Édition Collector',
    description:
      'Hommage fidèle aux pavillons en briques chaleureuses du Nord-Pas-de-Calais. Ce coffret d’exposition sur socle noir numéroté réunit une façade appareillée avec perron surélevé, deux grands cyprès coniques, une clôture blanche cintrée à l’avant et, côté jardin, une terrasse damier aménagée avec baie vitrée, store banne, salon de jardin, nichoir et saule pleureur.',
    highlights: [
      'Toiture bicolore en tuiles terre cuite & ocre avec antenne râteau',
      'Double façade détaillée : perron, garage en sous-sol et jardin arrière clos',
      'Terrasse en damier avec table 6 places, fauteuil rotin, store et nichoir',
      'Rendu 3D interactif à 360° avec ouverture du toit sur l’aménagement intérieur',
    ],
    thumbnail: nordAvantImg,
    hasInteractive3D: true,
    views: [
      {
        id: 'nord-3q-avant',
        label: 'Vue 3/4 avant',
        shortLabel: '3/4 Avant',
        type: 'image',
        src: nordAvantImg,
        alt: 'Vue 3/4 avant de la Maison en Briques Rouges du Nord en briques de collection',
        caption: 'Façade principale, perron en briques, double cyprès et clôture cintrée',
      },
      {
        id: 'nord-jardin',
        label: 'Jardin & terrasse',
        shortLabel: 'Jardin',
        type: 'image',
        src: nordJardinImg,
        alt: 'Vue arrière jardin et terrasse de la Maison en Briques Rouges du Nord',
        caption: 'Terrasse damier, baie vitrée sous store, haies taillées et massif de rosiers',
      },
      {
        id: 'nord-entree',
        label: 'Détail entrée',
        shortLabel: 'Entrée',
        type: 'image',
        src: nordDetailEntreeImg,
        alt: 'Gros plan sur le perron, la porte cintrée et les rosiers de la maison du Nord',
        caption: 'Détail macro de la porte à imposte demi-lune, des marches et des rosiers',
      },
      {
        id: 'nord-3d',
        label: 'Rendu 3D 360°',
        shortLabel: 'Vue 3D',
        type: '3d',
        alt: 'Rendu 3D interactif de la Maison en Briques Rouges du Nord',
        caption: 'Explorez chaque brique à 360°, changez d’angle ou soulevez la toiture',
      },
    ],
  },
  {
    id: 'alsace',
    ref: 'RÉF. ALS-1804',
    plaqueText: 'ALS-1804 · Alsace',
    region: 'Alsace',
    title: "Maison à Colombages d'Alsace",
    subtitle: 'Pans de bois sculptés, volets verts & nid de cigognes',
    price: 139.9,
    pieces: 1640,
    baseStuds: '32 × 44 tenons',
    dimensions: '35,2 × 25,6 × 22,4 cm',
    age: '18+ Ans',
    difficulty: 'Expert · Édition Collector',
    description:
      'Architecture traditionnelle alsacienne aux façades ocre et crème rythmées par des colombages brun foncé. Comprend une toiture à forte pente en tuiles nuancées, un nid de cigognes sur la cheminée, des jardinières de géraniums rouges et une cour pavée avec tonneaux.',
    highlights: [
      'Colombages croisés en relief et encorbellement d’étage',
      'Volets persiennés vert forêt avec bacs à géraniums fleuris',
      'Cheminée sommée d’un nid de cigognes et cour pavée',
      'Rendu 3D interactif à 360° dans le même style brique sur socle noir',
    ],
    thumbnail: setAlsaceImg,
    hasInteractive3D: true,
    views: [
      {
        id: 'alsace-main',
        label: 'Vue 3/4 avant',
        shortLabel: 'Photo studio',
        type: 'image',
        src: setAlsaceImg,
        alt: "Maquette en briques de la Maison à Colombages d'Alsace sur socle noir",
        caption: 'Façade à pans de bois, cour pavée et toiture en tuiles nuancées',
      },
      {
        id: 'alsace-3d',
        label: 'Rendu 3D 360°',
        shortLabel: 'Vue 3D',
        type: '3d',
        alt: "Rendu 3D interactif de la Maison à Colombages d'Alsace",
        caption: 'Pivotez la maquette alsacienne à 360° et soulevez la toiture',
      },
    ],
  },
  {
    id: 'bretagne',
    ref: 'RÉF. BRE-1820',
    plaqueText: 'BRE-1820 · Bretagne',
    region: 'Bretagne',
    title: 'Chaumière & Pierre de Bretagne',
    subtitle: 'Granit gris appareillé, toit de chaume & hortensias bleus',
    price: 119.9,
    pieces: 1320,
    baseStuds: '32 × 44 tenons',
    dimensions: '35,2 × 25,6 × 17,8 cm',
    age: '18+ Ans',
    difficulty: 'Avancé · Édition Collector',
    description:
      'Charmante longère bretonne aux murs de granit gris moucheté et à l’épaisse couverture de chaume doré avec lucarnes arrondies. Bordée d’un muret en pierres sèches, d’un sentier dallé et de massifs d’hortensias bleu-mauve.',
    highlights: [
      'Appareillage de pierres de granit en briques nuancées gris clair et anthracite',
      'Toiture de chaume texturée avec double lucarne cintrée',
      'Volets bleu ardoise, muret en pierre sèche et hortensias côtiers',
      'Rendu 3D interactif à 360° avec ouverture du toit de chaume',
    ],
    thumbnail: setBretagneImg,
    hasInteractive3D: true,
    views: [
      {
        id: 'bretagne-main',
        label: 'Vue 3/4 avant',
        shortLabel: 'Photo studio',
        type: 'image',
        src: setBretagneImg,
        alt: 'Maquette en briques de la Chaumière et Pierre de Bretagne sur socle noir',
        caption: 'Murs en granit, chaume doré, volets bleus et hortensias en fleurs',
      },
      {
        id: 'bretagne-3d',
        label: 'Rendu 3D 360°',
        shortLabel: 'Vue 3D',
        type: '3d',
        alt: 'Rendu 3D interactif de la Chaumière et Pierre de Bretagne',
        caption: 'Explorez la chaumière bretonne sous tous les angles en 3D',
      },
    ],
  },
  {
    id: 'provence',
    ref: 'RÉF. PRV-1845',
    plaqueText: 'PRV-1845 · Provence',
    region: 'Provence',
    title: 'Mas Provençal en Pierre & Tuiles',
    subtitle: 'Pierre calcaire miel, pergola ombragée & rangs de lavande',
    price: 144.9,
    pieces: 1715,
    baseStuds: '32 × 48 tenons',
    dimensions: '38,4 × 25,6 × 20,2 cm',
    age: '18+ Ans',
    difficulty: 'Expert · Édition Collector',
    description:
      'Bâtisse lumineuse du Midi en pierres calcaires blondes, coiffée d’une toiture douce en tuiles canal. Un porche voûté en pierre ouvre sur une cour gravillonnée ponctuée de lavandes mauves, d’un olivier en pot et d’une pergola habillée de vigne vierge.',
    highlights: [
      'Porche d’entrée en arche de pierre et volets bleu lavande',
      'Pergola en bois couverte de feuillage grimpant sur terrasse dallée',
      'Cour gravillonnée, olivier en terre cuite, cyprès et massif de lavande',
      'Rendu 3D interactif à 360° avec ouverture de la toiture en tuiles',
    ],
    thumbnail: setProvenceImg,
    hasInteractive3D: true,
    views: [
      {
        id: 'provence-main',
        label: 'Vue 3/4 avant',
        shortLabel: 'Photo studio',
        type: 'image',
        src: setProvenceImg,
        alt: 'Maquette en briques du Mas Provençal en Pierre et Tuiles sur socle noir',
        caption: 'Pierres blondes, porche voûté, pergola végétalisée et lavandes',
      },
      {
        id: 'provence-3d',
        label: 'Rendu 3D 360°',
        shortLabel: 'Vue 3D',
        type: '3d',
        alt: 'Rendu 3D interactif du Mas Provençal en Pierre et Tuiles',
        caption: 'Inspectez le mas provençal, sa pergola et son cyprès en 3D',
      },
    ],
  },
  {
    id: 'savoie',
    ref: 'RÉF. SAV-1860',
    plaqueText: 'SAV-1860 · Savoie',
    region: 'Savoie',
    title: 'Chalet Alpin de Savoie',
    subtitle: 'Soubassement minéral, madriers bois & toiture enneigée',
    price: 149.9,
    pieces: 1790,
    baseStuds: '32 × 44 tenons',
    dimensions: '35,2 × 25,6 × 21,6 cm',
    age: '18+ Ans',
    difficulty: 'Expert · Édition Collector',
    description:
      'Chalet montagnard associant un rez-de-chaussée en pierre de taille et un étage en madriers de mélèze. Sa large toiture en ardoise débordante, poudrée de neige fraîche, abrite un balcon ouvragé, une réserve de bûches et deux sapins alpins.',
    highlights: [
      'Étage en rondins de bois profilés et balcon ciselé aux jardinières rouges',
      'Large toiture en ardoise soulignée de congères blanches',
      'Abri à bûches empilées et conifères alpins sur socle hivernal',
      'Rendu 3D interactif à 360° avec ouverture du toit enneigé',
    ],
    thumbnail: setSavoieImg,
    hasInteractive3D: true,
    views: [
      {
        id: 'savoie-main',
        label: 'Vue 3/4 avant',
        shortLabel: 'Photo studio',
        type: 'image',
        src: setSavoieImg,
        alt: 'Maquette en briques du Chalet Alpin de Savoie sur socle noir',
        caption: 'Madriers bois, soubassement pierre, bûcher couvert et neige fraîche',
      },
      {
        id: 'savoie-3d',
        label: 'Rendu 3D 360°',
        shortLabel: 'Vue 3D',
        type: '3d',
        alt: 'Rendu 3D interactif du Chalet Alpin de Savoie',
        caption: 'Explorez le chalet alpin, le bûcher et le balcon en 3D',
      },
    ],
  },
];

export function formatPriceFR(amount: number): string {
  return (
    amount
      .toFixed(2)
      .replace('.', ',')
      .replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0€'
  );
}

export function formatNumberFR(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
}
