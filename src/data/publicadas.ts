import { ENDPOINT } from '../form/enviar';
import type { Ingrediente, Receta } from './recetas';

/**
 * Las recetas que llegaron por el formulario y ya están marcadas como
 * "publicada" en la hoja de Google. Se guardan en el navegador para que el
 * libro las muestre enseguida la próxima vez, y se actualizan en silencio.
 */
const CLAVE = 'cocina:publicadas';

const txt = (v: unknown, max = 3000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const opt = (v: unknown, max?: number) => txt(v, max) || undefined;

/** Solo deja pasar lo que tiene forma de receta, por si la hoja trae algo raro. */
function limpiar(x: unknown): Receta | null {
  if (!x || typeof x !== 'object') return null;
  const r = x as Record<string, unknown>;
  const ingredientes: Ingrediente[] = Array.isArray(r.ingredientes)
    ? r.ingredientes
        .map((i) => (i && typeof i === 'object' ? (i as Record<string, unknown>) : {}))
        .map((i) => ({ cantidad: opt(i.cantidad, 80), item: txt(i.item, 200) }))
        .filter((i) => i.item)
        .slice(0, 60)
    : [];
  const pasos = Array.isArray(r.pasos) ? r.pasos.map((p) => txt(p, 1500)).filter(Boolean).slice(0, 40) : [];
  const nombre = txt(r.nombre, 120);
  const autor = txt(r.autor, 120);
  if (!nombre || !autor || !ingredientes.length || !pasos.length) return null;

  const f = r.foto && typeof r.foto === 'object' ? (r.foto as Record<string, unknown>) : null;
  const src = f ? txt(f.src, 500) : '';
  // solo fotos guardadas en el Drive del buzón
  const foto =
    src.startsWith('https://drive.google.com/thumbnail?id=')
      ? { src, alt: txt(f!.alt, 200) || `Foto de ${nombre.toLowerCase()}`, credito: txt(f!.credito, 120), url: src }
      : undefined;
  const ocasion = r.ocasion === 'diario' || r.ocasion === 'domingo' || r.ocasion === 'fiesta' ? r.ocasion : undefined;

  return {
    id: `hoja-${txt(r.id, 40) || nombre}`,
    nombre,
    apodo: opt(r.apodo, 200),
    municipio: txt(r.municipio, 80) || '—',
    departamento: txt(r.departamento, 80) || '—',
    fecha: txt(r.fecha, 40),
    foto,
    historia: opt(r.historia),
    porciones: txt(r.porciones, 60) || '—',
    tiempo: opt(r.tiempo, 80),
    ocasion,
    ingredientes,
    pasos,
    secreto: opt(r.secreto, 600),
    deQuien: opt(r.deQuien, 120),
    acompana: opt(r.acompana, 200),
    autor,
    relacion: opt(r.relacion, 120),
  };
}

const limpiarTodas = (lista: unknown): Receta[] =>
  Array.isArray(lista) ? lista.map(limpiar).filter((r): r is Receta => r !== null) : [];

export function publicadasGuardadas(): Receta[] {
  if (!ENDPOINT) return [];
  try {
    return limpiarTodas(JSON.parse(localStorage.getItem(CLAVE) ?? '[]'));
  } catch {
    return [];
  }
}

/** Pide al buzón las publicadas. Devuelve null si no hubo respuesta. */
export async function pedirPublicadas(): Promise<Receta[] | null> {
  if (!ENDPOINT) return null;
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), 20000);
  try {
    const r = await fetch(ENDPOINT, { signal: corte.signal });
    if (!r.ok) return null;
    const datos = (await r.json()) as { recetas?: unknown };
    const recetas = limpiarTodas(datos.recetas);
    try {
      localStorage.setItem(CLAVE, JSON.stringify(recetas));
    } catch {
      /* sin espacio: igual se muestran */
    }
    return recetas;
  } catch {
    return null;
  } finally {
    clearTimeout(reloj);
  }
}
