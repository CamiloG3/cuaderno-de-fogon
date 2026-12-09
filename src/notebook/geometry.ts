import { createContext, useContext, type ReactNode } from 'react';

/**
 * Medidas del libro en "em". El tamaño de letra del libro se calcula según
 * la pantalla, así todo (papel, letra, tapas) escala junto.
 *
 * En computador es un libro de tapa dura abierto a doble página.
 * En celular es un recetario de bolsillo: hojas más angostas y altas,
 * para que la letra quede grande, y cada receta ocupa más páginas.
 */
export type Dims = {
  W: number; // ancho de la tapa (la hoja de papel es un poco más pequeña)
  H: number; // alto de la tapa
  G: number; // ancho del lomo entre las dos páginas
};

export const CUADERNO: Dims = { W: 35, H: 45.5, G: 0.6 };
export const LIBRETA: Dims = { W: 23, H: 44, G: 0.5 };

export const SHEET_T = 0.08; // grosor visual de cada hoja
export const BOARD_T = 0.32; // grosor de la tapa de cartón
export const EXTRA_T = 0.7; // el bloque de hojas que todavía no tienen receta

export const DimsContext = createContext<Dims>(CUADERNO);
export const useDims = () => useContext(DimsContext);

export type Face = {
  /** Lo que se anuncia a lectores de pantalla y en la barra de abajo */
  label: string;
  kind: 'paper' | 'board';
  node: ReactNode;
};

export type Sheet = { id: string; front: Face; back: Face };

/** Grosor de la pila izquierda: la tapa delantera abajo y las hojas ya pasadas encima. */
export function leftThickness(count: number) {
  return count === 0 ? 0 : BOARD_T + (count - 1) * SHEET_T;
}

/** Grosor de la pila derecha: la contratapa, las hojas en blanco del final y las hojas que faltan. */
export function rightThickness(count: number) {
  return BOARD_T + EXTRA_T + count * SHEET_T;
}
