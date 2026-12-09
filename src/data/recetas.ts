/**
 * Cada receta tiene los mismos campos que pedirá el formulario.
 * Más adelante esta lista vendrá de la hoja de cálculo donde llegan las respuestas.
 *
 * En los pasos se puede escribir una corrección así: [[lo tachado|lo corregido]]
 * y se dibuja como si alguien hubiera tachado y reescrito en rojo.
 */
export type Ingrediente = { cantidad?: string; item: string };

export type Receta = {
  id: string;
  nombre: string;
  apodo?: string;
  municipio: string;
  departamento: string;
  fecha: string;
  foto?: { src: string; alt: string; credito: string; url: string };
  historia?: string;
  porciones: string;
  ingredientes: Ingrediente[];
  pasos: string[];
  secreto?: string;
  deQuien?: string;
  acompana?: string;
  tiempo?: string;
  /** cuándo se cocina en la casa */
  ocasion?: 'diario' | 'domingo' | 'fiesta';
  autor: string;
  relacion?: string;
};

/** Color del separador de cada región (pestaña en el borde de la hoja). */
export const coloresRegion: Record<string, { fondo: string; texto: string }> = {
  'Valle del Cauca': { fondo: '#2f8a5b', texto: '#ffffff' },
  Cundinamarca: { fondo: '#e0b43a', texto: '#2b2205' },
  Antioquia: { fondo: '#c8343a', texto: '#ffffff' },
  Boyacá: { fondo: '#5b6fb5', texto: '#ffffff' },
  Atlántico: { fondo: '#e07b2f', texto: '#2b1605' },
};
export const colorPorDefecto = { fondo: '#7d93a3', texto: '#ffffff' };

export const recetas: Receta[] = [
  {
    id: 'sancocho-de-gallina',
    nombre: 'Sancocho de gallina',
    apodo: 'en la casa le decimos “el sancocho del paseo”',
    municipio: 'Tuluá',
    departamento: 'Valle del Cauca',
    fecha: '12 de mayo',
    foto: {
      src: 'fotos/sancocho-de-gallina.jpg',
      alt: 'Plato de sancocho de gallina con mazorca, papa y yuca sobre un mantel bordado',
      credito: 'Foto: Luis Ángel Camargo, CC BY-SA 2.0',
      url: 'https://commons.wikimedia.org/wiki/File:Sancocho_de_gallina.jpg',
    },
    historia:
      'Me la enseñó mi abuela Rosalba. Se hace los domingos de paseo de olla al río, en fogón de leña.',
    porciones: 'para 8',
    ingredientes: [
      { cantidad: '1', item: 'gallina criolla despresada' },
      { cantidad: '3', item: 'mazorcas en trozos' },
      { cantidad: '3', item: 'plátanos verdes' },
      { cantidad: '1 kilo', item: 'de yuca' },
      { cantidad: '6', item: 'papas pastusas' },
      { cantidad: '4 tallos', item: 'de cebolla larga' },
      { cantidad: '1 cabeza', item: 'de ajo machacada' },
      { cantidad: 'un manojo', item: 'de cilantro' },
      { cantidad: 'unas hojas', item: 'de cilantro cimarrón' },
      { cantidad: 'una pizca', item: 'de comino' },
      { item: 'sal, la que pida' },
      { cantidad: '4 litros', item: 'de agua' },
    ],
    pasos: [
      'Poner la gallina en la olla con el agua fría, la cebolla, el ajo y sal. Dejar hervir [[media hora|40 minutos]], quitándole la espuma.',
      'Echar la mazorca primero, que es la que más se demora.',
      'A los 15 minutos echar el plátano partido en pedazos (ver el secreto).',
      'Luego la yuca y la papa. Tapar y dejar a fuego medio hasta que la yuca se abra.',
      'Al final el comino, el cilantro cimarrón y la mitad del cilantro. Probar de sal.',
      'Servir con el resto del cilantro picado por encima.',
    ],
    secreto:
      'El plátano se parte con la uña, nunca con cuchillo. Así suelta el almidón y el caldo espesa solito.',
    deQuien: 'el secreto de la abuela',
    acompana: 'arroz blanco, aguacate y ají',
    tiempo: '1 hora y media, más o menos',
    ocasion: 'domingo',
    autor: 'Laura M.',
    relacion: 'nieta de Rosalba',
  },
  {
    id: 'ajiaco-santafereno',
    nombre: 'Ajiaco santafereño',
    apodo: 'mi papá lo llama “el ajiaco de los domingos fríos”',
    municipio: 'Bogotá',
    departamento: 'Cundinamarca',
    fecha: '3 de agosto',
    foto: {
      src: 'fotos/ajiaco-santafereno.jpg',
      alt: 'Ajiaco servido en olla de barro negra junto a arroz blanco y aguacate',
      credito: 'Foto: Jdvillalobos, CC BY 4.0',
      url: 'https://commons.wikimedia.org/wiki/File:Ajiaco-santafere%C3%B1o.JPG',
    },
    historia:
      'Me lo enseñó mi papá, Hernando. Lo hace cuando llueve en Bogotá y llegan visitas sin avisar.',
    porciones: 'para 6',
    ingredientes: [
      { cantidad: '3', item: 'pechugas de pollo' },
      { cantidad: '1 kilo', item: 'de papa sabanera' },
      { cantidad: '1 kilo', item: 'de papa pastusa' },
      { cantidad: '1/2 kilo', item: 'de papa criolla' },
      { cantidad: '3', item: 'mazorcas en trozos' },
      { cantidad: '2 tallos', item: 'de cebolla larga' },
      { cantidad: '2 dientes', item: 'de ajo' },
      { cantidad: 'un buen puñado', item: 'de guascas secas' },
      { cantidad: '3 litros', item: 'de agua' },
      { item: 'sal y pimienta' },
      { cantidad: 'para servir', item: 'crema de leche, alcaparras y aguacate' },
    ],
    pasos: [
      'Cocinar el pollo con la cebolla, el ajo y sal en el agua. Sacarlo cuando esté blando y desmecharlo.',
      'En ese caldo echar la papa sabanera y la pastusa en tajadas, y la mazorca.',
      'Cuando la sabanera se empiece a deshacer, echar la papa criolla entera.',
      'Mover de vez en cuando con cuchara de palo para que no se pegue.',
      'Echar [[2 ramitas|un buen puñado]] de guascas en los últimos 10 minutos.',
      'Volver a meter el pollo desmechado. Cada quien le pone su crema y sus alcaparras en el plato.',
    ],
    secreto: 'Las guascas van al final. Si hierven mucho rato, el ajiaco queda amargo.',
    deQuien: 'lo que siempre repite mi papá',
    acompana: 'arroz blanco y aguacate',
    tiempo: '1 hora y 15 minutos',
    ocasion: 'fiesta',
    autor: 'Andrés P.',
    relacion: 'hijo de Hernando',
  },
];
