import { aReceta, type Borrador } from './borrador';

/**
 * A dónde llegan las recetas. Se configura al compilar con la variable
 * VITE_RECETAS_ENDPOINT (en GitHub: Settings → Secrets and variables →
 * Actions → Variables → RECETAS_ENDPOINT). Recibe un POST con JSON.
 * Mientras no exista, el formulario guarda la receta en el navegador y lo dice.
 */
export const ENDPOINT: string | undefined = import.meta.env.VITE_RECETAS_ENDPOINT;

export const envioConectado = Boolean(ENDPOINT);

export type Resultado = { estado: 'enviada' } | { estado: 'sin-servicio' } | { estado: 'error'; detalle: string };

export async function enviarReceta(b: Borrador, trampa: string): Promise<Resultado> {
  // el campo trampa está escondido: solo lo llenan los robots
  if (trampa) return { estado: 'enviada' };
  if (!ENDPOINT) return { estado: 'sin-servicio' };

  const { id: _id, foto: _foto, ...receta } = aReceta(b);
  const cuerpo = {
    receta,
    foto: b.foto || null,
    fotoPropia: b.fotoPropia,
    contacto: b.contacto.trim() || null,
    permiso: b.permiso,
    enviada: new Date().toISOString(),
  };
  try {
    const r = await fetch(ENDPOINT, {
      method: 'POST',
      // text/plain evita la consulta previa de CORS; el servicio lee el JSON igual
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(cuerpo),
    });
    if (!r.ok) return { estado: 'error', detalle: `El servidor respondió ${r.status}.` };
    // el buzón contesta { ok, error }; si no contesta JSON, se da por recibida
    const respuesta = await r.json().catch(() => ({ ok: true }));
    if (respuesta && respuesta.ok === false) return { estado: 'error', detalle: respuesta.error ?? '' };
    return { estado: 'enviada' };
  } catch {
    return { estado: 'error', detalle: 'No hubo conexión.' };
  }
}

/** Reduce la foto a 1200 px de lado y la pasa a JPEG, para que pese poco. */
export function reducirFoto(archivo: File, lado = 1200): Promise<string> {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, lado / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      mal(new Error('No se pudo abrir la foto.'));
    };
    img.src = url;
  });
}
