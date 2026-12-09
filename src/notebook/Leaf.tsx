import { useCallback, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useMotionValueEvent, type MotionValue } from 'motion/react';
import { useDims } from './geometry';

/** Franjas en que se parte la hoja para poder curvarla. */
const N = 14;
// cuánto se dobla cada unión: más cerca del lomo, un poco menos en la punta
const WEIGHTS = Array.from({ length: N }, (_, k) => (k === 0 ? 0 : N - k * 0.55));
const WEIGHT_TOTAL = WEIGHTS.reduce((a, b) => a + b, 0);
const RAD = Math.PI / 180;

type Props = {
  front: ReactNode;
  back: ReactNode;
  /** 0 = hoja acostada a la derecha, 1 = acostada a la izquierda */
  progress: MotionValue<number>;
  /** altura (em) de la pila de donde sale y a donde llega */
  zFrom: number;
  zTo: number;
  /** grados que se arquea la hoja a mitad de camino (0 = tapa rígida) */
  bend?: number;
  /** ya cayó: no seguir la animación aunque cambie el progreso */
  frozen?: boolean;
};

/**
 * Una hoja que gira desde el lomo. Se arma con N franjas encadenadas que se
 * doblan un poco entre sí, y así el papel se arquea: sube empinado desde la
 * costura y se va aplanando hacia el borde, como en un libro cosido.
 * Cada franja tiene su cara de frente y su cara de atrás; se muestra la que
 * mira hacia uno.
 */
export function Leaf({ front, back, progress, zFrom, zTo, bend = 34, frozen = false }: Props) {
  const { W, H, G } = useDims();
  const SW = W / N;
  const pivot = useRef<HTMLDivElement>(null);
  const slices = useRef<(HTMLDivElement | null)[]>([]);
  const fronts = useRef<(HTMLDivElement | null)[]>([]);
  const backs = useRef<(HTMLDivElement | null)[]>([]);

  const frozenRef = useRef(frozen);
  frozenRef.current = frozen;

  const apply = useCallback(
    (p: number) => {
      if (frozenRef.current) return;
      const theta = -180 * p;
      const b = bend * Math.sin(Math.PI * p);
      const z = zFrom + (zTo - zFrom) * p + 0.03;
      if (pivot.current) pivot.current.style.transform = `translateZ(${z}em) rotateY(${theta}deg)`;
      let phi = theta;
      for (let k = 0; k < N; k++) {
        const d = (b * WEIGHTS[k]) / WEIGHT_TOTAL;
        phi += d;
        const s = slices.current[k];
        const f = fronts.current[k];
        const bk = backs.current[k];
        if (!s || !f || !bk) continue;
        s.style.transform = `rotateY(${d}deg)`;
        const c = Math.cos(phi * RAD);
        const showFront = c >= 0;
        f.style.visibility = showFront ? 'visible' : 'hidden';
        bk.style.visibility = showFront ? 'hidden' : 'visible';
        // la luz viene de arriba: entre más parada está la franja, más oscura
        const shade = (1 - Math.abs(c)) * 0.34;
        (showFront ? f : bk).style.setProperty('--shade', shade.toFixed(3));
      }
    },
    [bend, zFrom, zTo],
  );

  useLayoutEffect(() => apply(progress.get()), [apply, progress]);
  useMotionValueEvent(progress, 'change', apply);

  const renderSlice = (k: number): ReactNode => {
    if (k >= N) return null;
    return (
      <div
        className="leaf__slice"
        ref={(el) => {
          slices.current[k] = el;
        }}
        style={{ left: `${k === 0 ? G / 2 : SW}em`, width: `${SW}em` }}
      >
        <div
          className="leaf__face"
          ref={(el) => {
            fronts.current[k] = el;
          }}
        >
          <div className="leaf__content" style={{ left: `${-k * SW}em` }}>
            {front}
          </div>
        </div>
        <div
          className="leaf__face leaf__face--back"
          ref={(el) => {
            backs.current[k] = el;
          }}
        >
          <div className="leaf__content" style={{ left: `${-(W - (k + 1) * SW)}em` }}>
            {back}
          </div>
        </div>
        {renderSlice(k + 1)}
      </div>
    );
  };

  return (
    <div className="leaf" aria-hidden="true">
      <div className="leaf__pivot" ref={pivot} style={{ left: `${W + G / 2}em`, height: `${H}em` }}>
        {renderSlice(0)}
      </div>
    </div>
  );
}
