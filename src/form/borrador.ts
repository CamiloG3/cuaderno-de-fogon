import type { Receta } from '../data/recetas';

/**
 * Lo que la persona va llenando en el formulario. Es casi una Receta, pero
 * con todo en texto (vacío mientras no se escriba) y con los datos que no se
 * imprimen en el libro: el contacto y el permiso para publicar.
 */
export type Borrador = {
  nombre: string;
  apodo: string;
  municipio: string;
  departamento: string;
  ocasion: '' | 'diario' | 'domingo' | 'fiesta';
  porciones: string;
  tiempo: string;
  ingredientes: { cantidad: string; item: string }[];
  pasos: string[];
  historia: string;
  secreto: string;
  deQuien: string;
  acompana: string;
  /** foto ya reducida, como data URL en JPEG */
  foto: string;
  fotoPropia: boolean;
  autor: string;
  relacion: string;
  /** correo o celular, solo para avisar cuando salga publicada */
  contacto: string;
  permiso: boolean;
};

export const borradorVacio = (): Borrador => ({
  nombre: '',
  apodo: '',
  municipio: '',
  departamento: '',
  ocasion: '',
  porciones: '',
  tiempo: '',
  ingredientes: [
    { cantidad: '', item: '' },
    { cantidad: '', item: '' },
    { cantidad: '', item: '' },
  ],
  pasos: ['', ''],
  historia: '',
  secreto: '',
  deQuien: '',
  acompana: '',
  foto: '',
  fotoPropia: false,
  autor: '',
  relacion: '',
  contacto: '',
  permiso: false,
});

const CLAVE = 'fogon:borrador';

export function cargarBorrador(): Borrador | null {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return null;
    return { ...borradorVacio(), ...JSON.parse(crudo) };
  } catch {
    return null;
  }
}

/** Devuelve false si el navegador no dejó guardar (por ejemplo, la foto no cupo). */
export function guardarBorrador(b: Borrador): boolean {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(b));
    return true;
  } catch {
    try {
      localStorage.setItem(CLAVE, JSON.stringify({ ...b, foto: '' }));
    } catch {
      /* sin espacio: se pierde solo si se cierra la pestaña */
    }
    return false;
  }
}

export function borrarBorrador() {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    /* nada */
  }
}

export const tieneAlgo = (b: Borrador) =>
  Boolean(b.nombre || b.historia || b.ingredientes.some((i) => i.item) || b.pasos.some((p) => p.trim()));

const limpio = (s: string) => s.trim().replace(/\s+/g, ' ');
const opcional = (s: string) => limpio(s) || undefined;

/** Convierte el borrador en una receta como las del libro. */
export function aReceta(b: Borrador): Receta {
  const nombre = limpio(b.nombre) || 'Tu receta';
  return {
    id: 'borrador',
    nombre,
    apodo: opcional(b.apodo),
    municipio: limpio(b.municipio) || '___',
    departamento: b.departamento || '___',
    fecha: new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long' }),
    foto: b.foto
      ? { src: b.foto, alt: `Foto de ${nombre.toLowerCase()}`, credito: `Foto: ${limpio(b.autor) || 'quien la compartió'}`, url: b.foto }
      : undefined,
    historia: opcional(b.historia),
    porciones: limpio(b.porciones) || '—',
    tiempo: opcional(b.tiempo),
    ocasion: b.ocasion || undefined,
    ingredientes: b.ingredientes
      .filter((i) => i.item.trim())
      .map((i) => ({ cantidad: opcional(i.cantidad), item: limpio(i.item) })),
    pasos: b.pasos.map(limpio).filter(Boolean),
    secreto: opcional(b.secreto),
    deQuien: opcional(b.deQuien),
    acompana: opcional(b.acompana),
    autor: limpio(b.autor) || '___',
    relacion: opcional(b.relacion),
  };
}

/** Lo que falta para poder seguir, por paso. La clave es el campo. */
export type Faltas = Partial<Record<keyof Borrador, string>>;

export function revisar(b: Borrador, paso: number): Faltas {
  const f: Faltas = {};
  if (paso === 0) {
    if (!b.nombre.trim()) f.nombre = 'Falta el nombre del plato.';
    if (!b.municipio.trim()) f.municipio = 'Falta dónde se cocina.';
    if (!b.departamento) f.departamento = 'Escoge el departamento.';
    if (!b.porciones.trim()) f.porciones = 'Falta decir para cuántos alcanza.';
  }
  if (paso === 1 && b.ingredientes.filter((i) => i.item.trim()).length < 2)
    f.ingredientes = 'Escribe por lo menos dos ingredientes.';
  if (paso === 2 && b.pasos.filter((p) => p.trim()).length < 2)
    f.pasos = 'Cuéntanos por lo menos dos pasos.';
  if (paso === 3 && !b.foto) f.foto = 'Falta la foto del plato.';
  if (paso === 3 && b.foto && !b.fotoPropia) f.fotoPropia = 'Confirma que la foto es tuya o que tienes permiso.';
  if (paso === 4) {
    if (!b.autor.trim()) f.autor = '¿Con qué nombre la firmamos?';
    if (!b.permiso) f.permiso = 'Sin este permiso no podemos imprimirla.';
  }
  return f;
}
