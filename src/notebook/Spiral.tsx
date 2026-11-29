import { HOLE_INSET, useDims } from './geometry';

/**
 * El espiral: cada argolla sale del hueco de la hoja izquierda, pasa por
 * encima del lomo y entra en el hueco de la hoja derecha.
 * Se dibuja una sombra aparte, un poco más abajo, sobre el papel.
 */
export function Spiral({ z }: { z: number }) {
  const { G, PITCH, RINGS, W } = useDims();
  const span = G + HOLE_INSET * 2;
  const ringH = 1.1;
  const rings = Array.from({ length: RINGS }, (_, i) => (i + 0.5) * PITCH - ringH / 2);
  const left = W - HOLE_INSET;

  return (
    <>
      <div className="spiral spiral--shadow" style={{ transform: `translateZ(${z - 0.25}em)` }} aria-hidden="true">
        {rings.map((top, i) => (
          <svg
            key={i}
            className="ring"
            style={{ left: `${left + 0.25}em`, top: `${top + 0.35}em`, width: `${span}em`, height: `${ringH}em` }}
            viewBox="0 0 46 11"
            preserveAspectRatio="none"
          >
            <path d="M3 7 C 13 1, 33 1, 43 7" fill="none" stroke="rgba(10,25,20,.38)" strokeWidth="3.2" strokeLinecap="round" />
          </svg>
        ))}
      </div>
      <div className="spiral" style={{ transform: `translateZ(${z}em)` }} aria-hidden="true">
        {rings.map((top, i) => (
          <svg
            key={i}
            className="ring"
            style={{ left: `${left}em`, top: `${top}em`, width: `${span}em`, height: `${ringH}em` }}
            viewBox="0 0 46 11"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id={`alambre-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f4f6f7" />
                <stop offset=".45" stopColor="#b9c1c6" />
                <stop offset="1" stopColor="#5f686e" />
              </linearGradient>
            </defs>
            {/* la parte de abajo del alambre, más oscura */}
            <path d="M3 7.6 C 13 1.8, 33 1.8, 43 7.6" fill="none" stroke="#4b5459" strokeWidth="3" strokeLinecap="round" />
            <path d="M3 7 C 13 1, 33 1, 43 7" fill="none" stroke={`url(#alambre-${i})`} strokeWidth="2.6" strokeLinecap="round" />
            {/* brillo */}
            <path d="M12 4.2 C 19 2.2, 27 2.2, 34 4.2" fill="none" stroke="rgba(255,255,255,.8)" strokeWidth=".7" strokeLinecap="round" />
          </svg>
        ))}
      </div>
    </>
  );
}
