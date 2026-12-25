export type ArtworkCategory = "Dibujo" | "Pintura";
export type ArtworkStatus = "Disponible" | "Adquirida";

export interface Artwork {
  id: string;
  index: string;
  title: string;
  category: ArtworkCategory;
  medium: string;
  dimensions: string;
  year: string;
  status: ArtworkStatus;
  image: string;
  width: number;
  height: number;
  room: "Sala I — Grafito" | "Sala II — Lienzo y Oro";
  notes: string;
}

/**
 * Ordered scroll progress anchors for hybrid navigation (Scroll + Keyboard + Touch).
 */
export const SECTIONS = [0.0, 0.28, 0.45, 0.65, 0.85, 1.0] as const;

export interface ViewpointMeta {
  index: string;
  total: string;
  label: string;
  range: [number, number];
}

export const VIEWPOINTS: ViewpointMeta[] = [
  { index: "01", total: "04", label: "El patio exterior", range: [0.0, 0.25] },
  { index: "02", total: "04", label: "El vestíbulo", range: [0.25, 0.4] },
  { index: "03", total: "04", label: "Galería principal", range: [0.4, 0.8] },
  { index: "04", total: "04", label: "Sala de contacto", range: [0.8, 1.01] },
];

/**
 * Architecture B: Cinematic Scroll-Driven Sequence Config.
 * Currently uses the symmetric entrance keyframe (t = 0.0) with axial dolly-in
 * interpolation. Ready to swap to a dense .webp/.avif frame sequence or .webm
 * video without changing the scroll controller.
 */
export const TOUR_MEDIA = {
  mode: "keyframe" as "keyframe" | "sequence" | "video",
  entranceImage: "/images/6ab12de0.jpeg",
  // Optional sequence configuration for future photogrammetry / render exports:
  sequencePattern: "/frames/dolly-%04d.webp",
  sequenceCount: 0,
  videoSrc: "",
};

export const ARTWORKS: Artwork[] = [
  {
    id: "raices-que-permanecen",
    index: "01",
    title: "Raíces que permanecen",
    category: "Dibujo",
    medium: "Lápiz y carboncillo sobre papel",
    dimensions: "42 × 59 cm",
    year: "2024",
    status: "Disponible",
    image: "/images/artworks/01-raices-que-permanecen.jpg",
    width: 1116,
    height: 846,
    room: "Sala I — Grafito",
    notes:
      "Estudio de memoria y arraigo en grafito profundo. El contraste entre los nopales y el bordado tradicional articula la permanencia del linaje.",
  },
  {
    id: "pensamientos-bajo-el-agua",
    index: "02",
    title: "Pensamientos bajo el agua",
    category: "Dibujo",
    medium: "Lápiz y carboncillo sobre papel",
    dimensions: "35 × 48 cm",
    year: "2024",
    status: "Disponible",
    image: "/images/artworks/02-pensamientos-bajo-el-agua.jpg",
    width: 393,
    height: 527,
    room: "Sala I — Grafito",
    notes:
      "Hiperrealismo íntimo donde las burbujas y el trazo fino del cabello suspendido traducen el silencio sumergido.",
  },
  {
    id: "forbes-mcduck",
    index: "03",
    title: "Forbes McDuck",
    category: "Pintura",
    medium: "Acrílicos sobre lienzo",
    dimensions: "60 × 75 cm",
    year: "2024",
    status: "Adquirida",
    image: "/images/artworks/03-forbes-mcduck.jpg",
    width: 393,
    height: 483,
    room: "Sala II — Lienzo y Oro",
    notes:
      "Sátira pop de alto contraste sobre la ambición contemporánea, resuelta en negros densos y acentos bermellón.",
  },
  {
    id: "el-ultimo-caballero",
    index: "04",
    title: "El último caballero",
    category: "Pintura",
    medium: "Acrílicos sobre lienzo",
    dimensions: "55 × 36 cm",
    year: "2024",
    status: "Disponible",
    image: "/images/artworks/04-el-ultimo-caballero.jpg",
    width: 338,
    height: 517,
    room: "Sala II — Lienzo y Oro",
    notes:
      "Claroscuro clásico de inspiración barroca: la armadura dorada y el corcel blanco emergen de un fondo abisal.",
  },
  {
    id: "don-quijote",
    index: "05",
    title: "Don Quijote",
    category: "Pintura",
    medium: "Acrílicos sobre lienzo",
    dimensions: "50 × 70 cm",
    year: "2024",
    status: "Adquirida",
    image: "/images/artworks/05-don-quijote.jpg",
    width: 338,
    height: 474,
    room: "Sala II — Lienzo y Oro",
    notes:
      "Síntesis gestual en tinta negra sobre fondo claro; homenaje al trazo libre y a la silueta universal de la caballería.",
  },
  {
    id: "mirada-de-la-selva",
    index: "06",
    title: "Mirada de la selva",
    category: "Dibujo",
    medium: "Lápiz y carboncillo sobre papel",
    dimensions: "38 × 54 cm",
    year: "2024",
    status: "Disponible",
    image: "/images/artworks/06-mirada-de-la-selva.jpg",
    width: 397,
    height: 567,
    room: "Sala I — Grafito",
    notes:
      "Acecho silencioso entre follaje velado. La textura del pelaje contrasta con el ritmo vertical de las hojas.",
  },
  {
    id: "a-ciegas",
    index: "07",
    title: "A ciegas",
    category: "Pintura",
    medium: "Acrílicos sobre lienzo",
    dimensions: "60 × 60 cm",
    year: "2024",
    status: "Disponible",
    image: "/images/artworks/07-a-ciegas.jpg",
    width: 439,
    height: 438,
    room: "Sala II — Lienzo y Oro",
    notes:
      "Escultura clásica intervenida por un brochazo horizontal de oro envejecido que tensiona la mirada y el canon.",
  },
  {
    id: "samurai",
    index: "08",
    title: "Samurái",
    category: "Dibujo",
    medium: "Lápiz y carboncillo sobre papel",
    dimensions: "42 × 59 cm",
    year: "2024",
    status: "Disponible",
    image: "/images/artworks/08-samurai.jpg",
    width: 635,
    height: 850,
    room: "Sala I — Grafito",
    notes:
      "Retrato de disciplina y quietud. El grabado minucioso del kabuto y la armadura dialoga con la serenidad del rostro.",
  },
  {
    id: "cristo-en-cubismo",
    index: "09",
    title: "Cristo en cubismo",
    category: "Pintura",
    medium: "Acrílicos sobre lienzo",
    dimensions: "43 × 43 cm",
    year: "2024",
    status: "Adquirida",
    image: "/images/artworks/09-cristo-en-cubismo.jpg",
    width: 381,
    height: 378,
    room: "Sala II — Lienzo y Oro",
    notes:
      "Geometría sacra fragmentada en planos de grisalla y ocre dorado, equilibrando severidad arquitectónica y recogimiento.",
  },
  {
    id: "portale-maggiore-duomo-di-milano",
    index: "10",
    title: "Portale Maggiore del Duomo di Milano",
    category: "Dibujo",
    medium: "Lápiz y carboncillo sobre papel",
    dimensions: "42 × 59 cm",
    year: "2024",
    status: "Adquirida",
    image: "/images/artworks/10-portale-maggiore-duomo.jpg",
    width: 373,
    height: 501,
    room: "Sala I — Grafito",
    notes:
      "Estudio arquitectónico y escultórico de altísima densidad lineal sobre el bajorrelieve gótico de Milán.",
  },
  {
    id: "buho",
    index: "11",
    title: "Búho",
    category: "Pintura",
    medium: "Acrílicos sobre lienzo",
    dimensions: "50 × 50 cm",
    year: "2024",
    status: "Adquirida",
    image: "/images/artworks/11-buho.jpg",
    width: 449,
    height: 456,
    room: "Sala II — Lienzo y Oro",
    notes:
      "Plumaje expresivo en blanco y negro interrumpido únicamente por la incandescencia ámbar de los ojos.",
  },
  {
    id: "la-jarocha",
    index: "12",
    title: "La jarocha",
    category: "Pintura",
    medium: "Acrílicos sobre lienzo",
    dimensions: "70 × 52 cm",
    year: "2024",
    status: "Disponible",
    image: "/images/artworks/12-la-jarocha.jpg",
    width: 616,
    height: 458,
    room: "Sala II — Lienzo y Oro",
    notes:
      "Movimiento facetado del vestido tradicional veracruzano con destellos de hoja de oro sobre planos cromáticos vibrantes.",
  },
  {
    id: "rostro-de-guerra",
    index: "13",
    title: "Rostro de guerra",
    category: "Dibujo",
    medium: "Lápiz y carboncillo sobre papel",
    dimensions: "36 × 55 cm",
    year: "2024",
    status: "Disponible",
    image: "/images/artworks/13-rostro-de-guerra.jpg",
    width: 339,
    height: 524,
    room: "Sala I — Grafito",
    notes:
      "Tensión entre la dureza metálica del yelmo bruñido y la vulnerabilidad contenida en la mirada.",
  },
  {
    id: "mona-lisa-en-cubismo",
    index: "14",
    title: "Mona Lisa en cubismo",
    category: "Pintura",
    medium: "Acrílicos sobre lienzo",
    dimensions: "60 × 70 cm",
    year: "2024",
    status: "Adquirida",
    image: "/images/artworks/14-mona-lisa-en-cubismo.jpg",
    width: 341,
    height: 398,
    room: "Sala II — Lienzo y Oro",
    notes:
      "Relectura prismática del icono renacentista en facetas monocromáticas con incrustaciones de pan de oro.",
  },
  {
    id: "carmen",
    index: "15",
    title: "Carmen",
    category: "Pintura",
    medium: "Acrílicos sobre lienzo",
    dimensions: "76 × 57 cm",
    year: "2024",
    status: "Disponible",
    image: "/images/artworks/15-carmen.jpg",
    width: 337,
    height: 457,
    room: "Sala II — Lienzo y Oro",
    notes:
      "Retrato velado por luz vertical y lámina de oro envejecido; quietud, introspección y materia.",
  },
  {
    id: "angel-de-oro",
    index: "16",
    title: "Ángel de oro",
    category: "Pintura",
    medium: "Acrílicos sobre lienzo",
    dimensions: "94 × 71 cm",
    year: "2024",
    status: "Disponible",
    image: "/images/artworks/16-angel-de-oro.jpg",
    width: 352,
    height: 489,
    room: "Sala II — Lienzo y Oro",
    notes:
      "Pieza de gran formato que sintetiza el espíritu de la exposición: perfil escultórico en grisalla coronado por alas doradas.",
  },
];
