import { createContext, useContext, type ReactNode } from 'react';

/**
 * Medidas del cuaderno en "em". El tamaño de letra del cuaderno se calcula
 * según la pantalla, así todo (papel, letra, argollas) escala junto.
 *
 * En computador es un cuaderno grande abierto a doble página.
 * En celular es una libreta de bolsillo: hojas más angostas y altas,
 * para que la letra quede grande, y cada receta ocupa más páginas.
 */
export type Dims = {
  W: number; // ancho de una tapa / hoja
  H: number; // alto
  G: number; // espacio del espiral entre las dos hojas
  RINGS: number; // argollas del espiral
  PITCH: number;
};

const make = (W: number, H: number, G: number, RINGS: number): Dims => ({ W, H, G, RINGS, PITCH: H / RINGS });

export const CUADERNO = make(35, 45.5, 2.6, 21);
export const LIBRETA = make(23, 44, 2.2, 19);

export const HOLE_INSET = 0.95; // distancia del hueco al borde del lomo
export const SHEET_T = 0.09; // grosor visual de cada hoja
export const BOARD_T = 0.22; // grosor de la tapa de cartón
export const EXTRA_T = 0.35; // hojas en blanco al final del cuaderno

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
