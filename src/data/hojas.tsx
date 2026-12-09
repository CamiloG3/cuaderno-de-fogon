import type { ReactNode } from 'react';
import type { Sheet } from '../notebook/geometry';
import { EnBlanco, InteriorPortada, Invitacion, Portada, Presentacion } from '../pages/Otras';
import { RecetaPagina, type Seccion } from '../pages/Receta';
import type { Receta } from './recetas';

type Lado = 'left' | 'right';
type Pagina = { label: string; render: (side: Lado, folio: number) => ReactNode };

/**
 * Cómo se reparte una receta en páginas. La primera página de cada receta
 * siempre cae a la izquierda, para que la receta quede abierta frente a uno.
 *  - cuaderno (computador): 2 páginas, una doble página por receta
 *  - libreta (celular): 4 páginas, una sección por página
 */
const REPARTO: Record<'cuaderno' | 'libreta', { secciones: Seccion[]; sufijo: string }[]> = {
  cuaderno: [
    { secciones: ['encabezado', 'ingredientes'], sufijo: '' },
    { secciones: ['pasos', 'secreto'], sufijo: ', preparación' },
  ],
  libreta: [
    { secciones: ['encabezado'], sufijo: '' },
    { secciones: ['ingredientes'], sufijo: ', ingredientes' },
    { secciones: ['pasos'], sufijo: ', preparación' },
    { secciones: ['secreto'], sufijo: ', el secreto' },
  ],
};

/**
 * Arma las hojas del cuaderno. La tapa va primero (por dentro tiene el índice).
 * Después las páginas se juntan de a dos: cada hoja tiene un frente (página
 * derecha) y un reverso (página izquierda cuando ya se pasó).
 */
export function armarHojas(recetas: Receta[], modo: 'cuaderno' | 'libreta'): Sheet[] {
  const reparto = REPARTO[modo];
  const paginas: Pagina[] = [];

  paginas.push({ label: 'Para empezar', render: (_s, f) => <Presentacion folio={f} /> });

  const inicio: number[] = [];
  recetas.forEach((r, i) => {
    inicio.push(paginas.length);
    reparto.forEach(({ secciones, sufijo }) =>
      paginas.push({
        label: `${r.nombre}${sufijo}`,
        render: (side, folio) => <RecetaPagina r={r} indice={i} folio={folio} side={side} secciones={secciones} />,
      }),
    );
  });

  paginas.push({ label: 'Tu receta', render: (_s, f) => <Invitacion folio={f} /> });
  paginas.push({ label: 'Hoja en blanco', render: (side, f) => <EnBlanco side={side} folio={f} /> });
  if (paginas.length % 2 === 1) paginas.push({ label: 'Hoja en blanco', render: (side) => <EnBlanco side={side} /> });

  // la página k (desde 0) es frente si k es par, reverso si es impar; su folio es k + 1
  const lado = (k: number): Lado => (k % 2 === 0 ? 'right' : 'left');
  const hojaDePagina = (k: number) => Math.floor(k / 2) + 1; // +1 por la tapa

  const entradas = recetas.map((r, i) => ({
    nombre: r.nombre,
    folio: inicio[i] + 1,
    // para ver una página izquierda hay que haber pasado la hoja que la tiene al reverso
    hoja: hojaDePagina(inicio[i]) + 1,
  }));

  const hojas: Sheet[] = [
    {
      id: 'tapa',
      front: { label: 'Tapa del recetario', kind: 'board', node: <Portada /> },
      back: { label: 'Índice', kind: 'board', node: <InteriorPortada entradas={entradas} /> },
    },
  ];
  for (let k = 0; k < paginas.length; k += 2) {
    const a = paginas[k];
    const b = paginas[k + 1];
    hojas.push({
      id: `hoja-${k / 2 + 1}`,
      front: { label: a.label, kind: 'paper', node: a.render(lado(k), k + 1) },
      back: { label: b.label, kind: 'paper', node: b.render(lado(k + 1), k + 2) },
    });
  }
  return hojas;
}
