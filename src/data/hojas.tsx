import type { Sheet } from '../notebook/geometry';
import { EnBlanco, InteriorPortada, Invitacion, Portada, Presentacion } from '../pages/Otras';
import { RecetaDer, RecetaIzq } from '../pages/Receta';
import type { Receta } from './recetas';

/**
 * Arma las hojas del cuaderno. Cada hoja tiene frente (página derecha)
 * y reverso (página izquierda cuando ya se pasó). Una receta queda abierta
 * en dos páginas: el reverso de una hoja y el frente de la siguiente.
 *
 * hoja 0: tapa / índice
 * hoja 1: presentación / receta 1 (izquierda)
 * hoja 2: receta 1 (derecha) / receta 2 (izquierda)
 * ...
 */
export function armarHojas(recetas: Receta[]): Sheet[] {
  const entradas = recetas.map((r, i) => ({ nombre: r.nombre, folio: 2 + i * 2, hoja: i + 2 }));
  const hojas: Sheet[] = [];

  hojas.push({
    id: 'tapa',
    front: { label: 'Tapa del cuaderno', kind: 'board', node: <Portada /> },
    back: { label: 'Índice', kind: 'board', node: <InteriorPortada entradas={entradas} /> },
  });

  let folio = 1;
  let frente: Sheet['front'] = { label: 'Para empezar', kind: 'paper', node: <Presentacion folio={folio++} /> };

  recetas.forEach((r, i) => {
    const izq = { label: r.nombre, kind: 'paper' as const, node: <RecetaIzq r={r} indice={i} folio={folio++} /> };
    hojas.push({ id: `hoja-${i + 1}`, front: frente, back: izq });
    frente = { label: `${r.nombre}, preparación`, kind: 'paper', node: <RecetaDer r={r} indice={i} folio={folio++} /> };
  });

  const invitacion = { label: 'Tu receta', kind: 'paper' as const, node: <Invitacion folio={folio++} /> };
  hojas.push({ id: `hoja-${recetas.length + 1}`, front: frente, back: invitacion });
  hojas.push({
    id: 'final',
    front: { label: 'Hoja en blanco', kind: 'paper', node: <EnBlanco side="right" folio={folio++} /> },
    back: { label: 'Hoja en blanco', kind: 'paper', node: <EnBlanco side="left" /> },
  });
  return hojas;
}
