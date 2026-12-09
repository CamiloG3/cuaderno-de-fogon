import { useLayoutEffect, useRef, useState } from 'react';
import type { Receta } from '../data/recetas';
import { CUADERNO, DimsContext, LIBRETA } from '../notebook/geometry';
import { RecetaPagina, type Seccion } from '../pages/Receta';

type Pagina = { secciones: Seccion[]; side: 'left' | 'right'; nombre: string };

const CUADERNO_PAGINAS: Pagina[] = [
  { secciones: ['encabezado', 'ingredientes'], side: 'left', nombre: 'la página de la izquierda' },
  { secciones: ['pasos', 'secreto'], side: 'right', nombre: 'la página de la derecha' },
];
const LIBRETA_PAGINAS: Pagina[] = [
  { secciones: ['encabezado'], side: 'left', nombre: 'la primera página' },
  { secciones: ['ingredientes'], side: 'right', nombre: 'la página de ingredientes' },
  { secciones: ['pasos'], side: 'left', nombre: 'la página de los pasos' },
  { secciones: ['secreto'], side: 'right', nombre: 'la página del secreto' },
];

/**
 * La receta impresa tal como saldría en el libro: la doble página en
 * computador, las cuatro páginas una debajo de otra en el celular.
 * Avisa si algo no cabe en su página.
 */
export function VistaPrevia({ r, numero, libreta }: { r: Receta; numero: number; libreta: boolean }) {
  const dims = libreta ? LIBRETA : CUADERNO;
  const paginas = libreta ? LIBRETA_PAGINAS : CUADERNO_PAGINAS;
  const caja = useRef<HTMLDivElement>(null);
  const [fs, setFs] = useState(10);
  const [largas, setLargas] = useState<string[]>([]);

  // el tamaño de letra sale del ancho disponible, igual que en el libro
  useLayoutEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => {
      const ancho = el.clientWidth;
      const em = libreta ? dims.W : 2 * dims.W + dims.G;
      setFs(Math.max(6, Math.min(16, ancho / em)));
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [libreta, dims]);

  // qué páginas se pasan del renglón final
  useLayoutEffect(() => {
    const el = caja.current;
    if (!el) return;
    const revisar = () => {
      const cuerpos = Array.from(el.querySelectorAll<HTMLElement>('.paper__body'));
      setLargas(
        cuerpos.flatMap((c, k) => (c.scrollHeight > c.clientHeight + 2 ? [paginas[k].nombre] : [])),
      );
    };
    revisar();
    // las letras a mano pueden cargar después y cambiar las medidas
    document.fonts?.ready.then(revisar);
  }, [r, fs, paginas]);

  return (
    <div className="vista">
      {largas.length > 0 && (
        <p className="vista__aviso" role="status">
          Se pasa un poco de {largas.join(' y de ')}. Puedes acortar algo, o mandarla así y nosotros la acomodamos al
          imprimirla.
        </p>
      )}
      <div ref={caja} className="vista__mesa">
        <DimsContext.Provider value={dims}>
          <div
            className={libreta ? 'vista__paginas vista__paginas--libreta' : 'vista__paginas'}
            data-libreta={libreta || undefined}
            style={{ fontSize: `${fs}px` }}
          >
            {paginas.map((p, k) => (
              <div
                key={p.secciones.join('-')}
                className={`vista__pagina vista__pagina--${p.side}`}
                style={{ width: `${dims.W}em`, height: `${dims.H}em` }}
              >
                <RecetaPagina r={r} indice={numero - 1} folio={k + 1} side={p.side} secciones={p.secciones} />
              </div>
            ))}
          </div>
        </DimsContext.Provider>
      </div>
    </div>
  );
}
