import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as RPointerEvent,
} from 'react';
import { animate, motion, useMotionValue, useMotionValueEvent, type MotionValue } from 'motion/react';
import { Leaf } from './Leaf';
import { Stack } from './Stack';
import { CUADERNO, DimsContext, LIBRETA, leftThickness, rightThickness, type Dims, type Sheet } from './geometry';

type Flip = { sheet: number; dir: 1 | -1 };
/** La hoja que se dibuja girando. Al terminar se congela un par de cuadros
 *  encima de la pila, mientras la página nueva termina de pintarse debajo. */
type LeafState = Flip & { id: number; zFrom: number; zTo: number; frozen: boolean };
type Focus = 'left' | 'right';

const NotebookContext = createContext<{ jumpTo: (turned: number) => void }>({ jumpTo: () => {} });
export const useNotebook = () => useContext(NotebookContext);

export type Layout = { fs: number; mobile: boolean; dims: Dims };

/** Elige cuaderno o libreta y el tamaño de letra para que quepa en la pantalla. */
export function useLayout(): Layout {
  const calc = (): Layout => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const mobile = vw < 860;
    const dims = mobile ? LIBRETA : CUADERNO;
    const chrome = mobile ? 132 : 170; // encabezado y controles
    const fs = mobile
      ? Math.min((vw - 28) / (dims.W + 0.8), (vh - chrome) / (dims.H + 1.5))
      : Math.min((vw - 64) / (2 * dims.W + dims.G + 2), (vh - chrome) / (dims.H + 2.5));
    return { fs: Math.max(6, Math.min(fs, 19)), mobile, dims };
  };
  const [layout, setLayout] = useState(calc);
  useEffect(() => {
    const on = () => setLayout(calc());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return layout;
}

/**
 * Cómo se mueve el cuaderno: la hoja gira con curvatura, y al soltarla
 * cae con un resorte, como papel de verdad. Es igual con el dedo, el mouse,
 * los botones o el teclado.
 */
const MP = {
  flip: { duration: 0.95, ease: [0.42, 0.02, 0.2, 1] as const },
  hojear: { duration: 0.5, ease: [0.4, 0.05, 0.25, 1] as const },
  release: { type: 'spring' as const, stiffness: 90, damping: 17, restDelta: 0.001 },
  cam: { type: 'spring' as const, stiffness: 120, damping: 22 },
  bend: 34,
};

type DragState = {
  id: number;
  x0: number;
  y0: number;
  lastX: number;
  lastT: number;
  vx: number;
  side: Focus;
  mode: null | 'flip' | 'pan' | 'none';
  dir?: 1 | -1;
};

/** motion no conoce "em" para x, así que se arma el texto a mano. */
function useEm(v: MotionValue<number>) {
  const out = useMotionValue(`${v.get()}em`);
  useMotionValueEvent(v, 'change', (n) => out.set(`${n}em`));
  return out;
}

export function Notebook({ sheets, layout }: { sheets: Sheet[]; layout: Layout }) {
  const { fs, mobile, dims } = layout;
  const { W, H, G } = dims;
  const S = sheets.length;
  const maxTurned = S - 1; // la última hoja no se pasa: queda a la derecha

  const [turned, setTurnedState] = useState(0);
  const [flip, setFlip] = useState<Flip | null>(null);
  const [focus, setFocus] = useState<Focus>('right');
  const turnedRef = useRef(0);
  const setTurned = (t: number) => {
    turnedRef.current = t;
    setTurnedState(t);
  };

  const progress = useMotionValue(0);
  const busy = useRef(false);
  const drag = useRef<DragState | null>(null);
  const spineRef = useRef<HTMLDivElement>(null);
  const rightPageRef = useRef<HTMLDivElement>(null);
  const castLeft = useRef<HTMLDivElement>(null);
  const castRight = useRef<HTMLDivElement>(null);
  const mp = MP;
  const [leaf, setLeaf] = useState<LeafState | null>(null);
  const leafId = useRef(0);

  // si al girar el celular cambia el número de hojas, no quedar por fuera
  useEffect(() => {
    if (turnedRef.current > maxTurned) setTurned(maxTurned);
  }, [maxTurned]);

  // --- cámara ----------------------------------------------------------
  const camTarget = useCallback(
    (t: number, f: Focus) => {
      if (t === 0) return -(W + G) / 2; // cerrado: la tapa queda en el centro
      if (!mobile) return 0;
      return f === 'left' ? (W + G) / 2 : -(W + G) / 2;
    },
    [mobile, W, G],
  );
  const camX = useMotionValue(camTarget(0, 'right'));
  const camEm = useEm(camX);
  const firstCam = useRef(true);
  useLayoutEffect(() => {
    if (flip) return;
    animate(camX, camTarget(turned, focus), firstCam.current ? { duration: 0 } : mp.cam);
    firstCam.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turned, focus, flip, camTarget]);

  // --- qué hay en cada pila -------------------------------------------
  const leftCount = flip ? (flip.dir === 1 ? turned : turned - 1) : turned;
  const rightFirst = flip ? (flip.dir === 1 ? turned + 1 : turned) : turned;
  const rightCount = S - rightFirst;
  const tL = leftThickness(leftCount);
  const tR = rightThickness(rightCount);
  const leftTop = leftCount > 0 ? sheets[leftCount - 1]?.back : null;
  const rightTop = rightFirst < S ? sheets[rightFirst]?.front : null;

  // --- sombra que proyecta la hoja mientras gira -------------------------
  useMotionValueEvent(progress, 'change', (p) => {
    const c = Math.cos(Math.PI * p);
    const o = Math.sin(Math.PI * p) * 0.42;
    if (castRight.current) {
      castRight.current.style.opacity = p < 0.5 ? String(o) : '0';
      castRight.current.style.width = `${Math.max(0, c) * 100}%`;
    }
    if (castLeft.current) {
      castLeft.current.style.opacity = p > 0.5 ? String(o) : '0';
      castLeft.current.style.width = `${Math.max(0, -c) * 100}%`;
    }
  });

  // --- pasar hojas -----------------------------------------------------
  const startFlip = useCallback(
    (from: number, dir: 1 | -1) => {
      const f: Flip = { sheet: dir === 1 ? from : from - 1, dir };
      // la hoja sale de encima de la pila derecha y llega encima de la izquierda,
      // contando su propio grosor para quedar justo donde va a quedar
      const lc = dir === 1 ? from : from - 1;
      const rc = dir === 1 ? S - from - 1 : S - from;
      const id = ++leafId.current;
      progress.set(dir === 1 ? 0 : 1);
      setFlip(f);
      setLeaf({ ...f, id, zFrom: rightThickness(rc + 1), zTo: leftThickness(lc + 1), frozen: false });
      busy.current = true;
    },
    [progress, S],
  );

  const endFlip = useCallback((from: number, dir: 1 | -1, completed: boolean, nextFocus?: Focus) => {
    // la hoja se queda quieta donde cayó (no se devuelve) mientras las pilas
    // se actualizan debajo; dos cuadros después se quita
    const id = leafId.current;
    setLeaf((l) => (l ? { ...l, frozen: true } : l));
    if (completed) setTurned(from + dir);
    if (nextFocus) setFocus(nextFocus);
    setFlip(null);
    busy.current = false;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => requestAnimationFrame(() => setLeaf((l) => (l && l.id === id ? null : l)))),
    );
  }, []);

  /** Pasa una hoja con animación completa (botones, teclado, índice). */
  const animateFlip = useCallback(
    async (dir: 1 | -1, quick = false) => {
      const from = turnedRef.current;
      const nextFocus: Focus = dir === 1 ? 'left' : 'right';
      startFlip(from, dir);
      // espera a que la hoja exista en pantalla antes de moverla
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      const t = quick ? mp.hojear : mp.flip;
      animate(camX, camTarget(from + dir, nextFocus), { duration: t.duration * 1.05, ease: [0.4, 0, 0.2, 1] });
      await animate(progress, dir === 1 ? 1 : 0, t);
      endFlip(from, dir, true, nextFocus);
    },
    [startFlip, endFlip, camX, camTarget, progress, mp],
  );

  const next = useCallback(() => {
    if (busy.current) return;
    if (mobile && turnedRef.current > 0 && focus === 'left') return setFocus('right');
    if (turnedRef.current < maxTurned) animateFlip(1);
  }, [mobile, focus, maxTurned, animateFlip]);

  const prev = useCallback(() => {
    if (busy.current) return;
    if (mobile && turnedRef.current > 0 && focus === 'right') return setFocus('left');
    if (turnedRef.current > 0) animateFlip(-1);
  }, [mobile, focus, animateFlip]);

  /** Hojea rápido hasta una hoja (desde el índice). */
  const jumpTo = useCallback(
    async (target: number) => {
      if (busy.current) return;
      target = Math.max(0, Math.min(maxTurned, target));
      while (turnedRef.current !== target) {
        await animateFlip(target > turnedRef.current ? 1 : -1, true);
      }
      setFocus('left');
    },
    [maxTurned, animateFlip],
  );

  // solo en desarrollo: permite congelar la animación para revisarla
  useEffect(() => {
    if (import.meta.env.DEV)
      (window as unknown as { __cuaderno: unknown }).__cuaderno = {
        progress,
        startFlip: (dir: 1 | -1) => startFlip(turnedRef.current, dir),
      };
  }, [progress, startFlip]);

  // teclado
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea, select, dialog')) return;
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [next, prev]);

  // --- arrastrar la hoja con el dedo o el mouse --------------------------
  const spineGeom = () => {
    const s = spineRef.current?.getBoundingClientRect();
    const r = rightPageRef.current?.getBoundingClientRect();
    if (!s || !r) return null;
    const x = s.left + s.width / 2;
    return { x, w: r.right - x };
  };

  const onPointerDown = (e: RPointerEvent) => {
    if (busy.current || e.button !== 0) return;
    const g = spineGeom();
    if (!g) return;
    drag.current = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      lastX: e.clientX,
      lastT: performance.now(),
      vx: 0,
      side: e.clientX >= g.x ? 'right' : 'left',
      mode: null,
    };
  };

  const onPointerMove = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    const now = performance.now();
    d.vx = (e.clientX - d.lastX) / Math.max(1, now - d.lastT);
    d.lastX = e.clientX;
    d.lastT = now;
    const t = turnedRef.current;

    if (d.mode === null) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) {
        if (Math.abs(dy) > 12) d.mode = 'none';
        return;
      }
      if (d.side === 'right' && dx < 0 && t < maxTurned) {
        d.mode = 'flip';
        d.dir = 1;
        startFlip(t, 1);
      } else if (d.side === 'left' && dx > 0 && t > 0) {
        d.mode = 'flip';
        d.dir = -1;
        startFlip(t, -1);
      } else if (mobile && t > 0) {
        d.mode = 'pan';
      } else {
        d.mode = 'none';
      }
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }

    if (d.mode === 'flip' && d.dir) {
      const g = spineGeom();
      if (!g) return;
      // la punta de la hoja sigue al dedo: x = lomo + ancho·cos(θ)
      const rel = Math.max(-1, Math.min(1, (e.clientX - g.x) / g.w));
      const p = Math.acos(rel) / Math.PI;
      progress.set(p);
      const a = d.dir === 1 ? camTarget(t, 'right') : camTarget(t, 'left');
      const b = d.dir === 1 ? camTarget(t + 1, 'left') : camTarget(t - 1, 'right');
      camX.set(a + (b - a) * (d.dir === 1 ? p : 1 - p));
    }
  };

  const onPointerUp = async (e: RPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId) return;
    const t = turnedRef.current;
    if (d.mode === 'pan') {
      const dx = e.clientX - d.x0;
      if (dx < -30) setFocus('right');
      if (dx > 30) setFocus('left');
      return;
    }
    if (d.mode !== 'flip' || !d.dir) return;
    const p = progress.get();
    const fling = d.vx * (d.dir === 1 ? -1 : 1) > 0.35;
    const completed = d.dir === 1 ? p > 0.4 || fling : p < 0.6 || fling;
    const target = d.dir === 1 ? (completed ? 1 : 0) : completed ? 0 : 1;
    const finalTurned = completed ? t + d.dir : t;
    const finalFocus: Focus = completed ? (d.dir === 1 ? 'left' : 'right') : d.dir === 1 ? 'right' : 'left';
    animate(camX, camTarget(finalTurned, finalFocus), mp.cam);
    await animate(progress, target, mp.release);
    endFlip(t, d.dir, completed, finalFocus);
  };

  // --- textos ------------------------------------------------------------
  const label =
    turned === 0
      ? sheets[0].front.label
      : mobile
        ? (focus === 'left' ? sheets[turned - 1]?.back : sheets[turned]?.front)?.label
        : `${sheets[turned - 1]?.back.label} · ${sheets[turned]?.front.label}`;

  const prevLabel =
    mobile && turned > 0 && focus === 'right'
      ? 'Página anterior'
      : turned === 1
        ? 'Cerrar el libro'
        : mobile
          ? 'Página anterior'
          : 'Hoja anterior';
  const nextLabel = turned === 0 ? 'Abrir el libro' : mobile ? 'Página siguiente' : 'Pasar la hoja';
  const atEnd = turned >= maxTurned && (!mobile || focus === 'right');

  // --- dibujo ------------------------------------------------------------
  const leafSheet = leaf ? sheets[leaf.sheet] : null;
  const closed = turned === 0 && !flip;
  // la cinta va en el lomo, encima de las páginas; con el libro cerrado
  // queda adentro y solo se asoma la punta por abajo
  const zCinta = closed ? tR - 0.04 : Math.max(tL, tR) + 0.06;

  const bookVars = {
    width: `${2 * W + G}em`,
    height: `${H}em`,
    '--W': `${W}em`,
    '--H': `${H}em`,
  } as CSSProperties;

  return (
    <DimsContext.Provider value={dims}>
      <NotebookContext.Provider value={{ jumpTo }}>
        <div className="stage" style={{ fontSize: `${fs}px` }} data-libreta={mobile || undefined}>
          <motion.div className="camera" style={{ translateX: camEm }}>
            <div
              className="book"
              style={bookVars}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              <div className="book__shadow" style={{ left: closed ? `${W + G}em` : 0 }} />
              {/* el lomo de tela, que se ve entre las dos tapas cuando el libro está abierto */}
              <div className="book__lomo" style={{ left: `${W - 0.6}em`, width: `${G + 1.2}em` }} />
              <Stack ref={castLeft} side="left" thickness={tL} top={leftTop?.node} board={leftCount > 0} />
              <div className="book__spine" ref={spineRef} style={{ left: `${W}em`, width: `${G}em` }} />
              <div className="book__right-ref" ref={rightPageRef} style={{ left: `${W + G}em`, width: `${W}em` }} />
              <Stack ref={castRight} side="right" thickness={tR} top={rightTop?.node} board />
              {leaf && leafSheet && (
                <Leaf
                  key={leaf.id}
                  front={leafSheet.front.node}
                  back={leafSheet.back.node}
                  progress={progress}
                  zFrom={leaf.zFrom}
                  zTo={leaf.zTo}
                  bend={leafSheet.front.kind === 'board' ? 0 : mp.bend}
                  frozen={leaf.frozen}
                />
              )}
              <div
                className={`cinta-marca${closed ? ' cinta-marca--cerrado' : ''}`}
                style={{
                  left: closed ? `${W + G + W * 0.2}em` : `${W + G / 2 - 0.5}em`,
                  transform: `translateZ(${zCinta}em) rotate(${closed ? 0 : 2.5}deg)`,
                }}
                aria-hidden="true"
              />
            </div>
          </motion.div>
        </div>
        <nav className="controls" aria-label="Hojas del recetario">
          <button className="controls__btn" type="button" onClick={prev} disabled={turned === 0}>
            {prevLabel}
          </button>
          <p className="controls__label" aria-live="polite">
            {label}
          </p>
          <button className="controls__btn controls__btn--main" type="button" onClick={next} disabled={atEnd}>
            {nextLabel}
          </button>
        </nav>
      </NotebookContext.Provider>
    </DimsContext.Provider>
  );
}
