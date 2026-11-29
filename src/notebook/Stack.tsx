import { forwardRef, type ReactNode } from 'react';
import { useDims } from './geometry';

type Props = {
  side: 'left' | 'right';
  /** grosor de la pila en em; 0 = no hay nada de ese lado */
  thickness: number;
  top: ReactNode;
  /** la tapa de cartón que va abajo de todo */
  board: boolean;
};

/**
 * Una pila de hojas con su canto visible abajo. La hoja de arriba muestra
 * su contenido; el canto se dibuja como un costado en 3D.
 */
export const Stack = forwardRef<HTMLDivElement, Props>(function Stack({ side, thickness, top, board }, castRef) {
  const { W, H, G } = useDims();
  const x = side === 'left' ? 0 : W + G;
  if (thickness <= 0) return null;
  return (
    <div className={`stack stack--${side}`} style={{ left: `${x}em`, width: `${W}em`, height: `${H}em` }}>
      {board && <div className={`stack__board stack__board--${side}`} />}
      <div className="stack__edge" style={{ height: `${thickness}em`, transform: `translateZ(${thickness}em) rotateX(-90deg)` }} />
      <div className="stack__top" style={{ transform: `translateZ(${thickness}em)` }}>
        {top}
        <div className="stack__cast" ref={castRef} />
      </div>
    </div>
  );
});
