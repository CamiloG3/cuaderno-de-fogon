import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as RPointerEvent,
} from 'react';
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion } from 'motion/react';
import { Leaf } from './Leaf';
import { Spiral } from './Spiral';
import { Stack } from './Stack';
import { G, H, W, leftThickness, rightThickness, type Sheet } from './geometry';

type Flip = { sheet: number; dir: 1 | -1 };
type Focus = 'left' | 'right';

const NotebookContext = createContext<{ jumpTo: (turned: number) => void }>({ jumpTo: () => {} });
export const useNotebook = () => useContext(NotebookContext);

/** Tamaño de letra del cuaderno para que quepa en la pantalla. */
function useBookSize() {
  const calc = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const mobile = vw < 860;
    const chrome = mobile ? 150 : 170; // encabezado y controles
    const fs = mobile
      ? Math.min((vw - 36) / (W + 1.2), (vh - chrome) / (H + 2))
      : Math.min((vw - 64) / (2 * W + G + 2), (vh - chrome) / (H + 2.5));
    return { fs: Math.max(6, Math.min(fs, 19)), mobile };
  };
  const [size, setSize] = useState(calc);
  useEffect(() => {
    const on = () => setSize(calc());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return size;
}

type DragState = {
  id: number;
  x0: number;
  y0: number;
  t0: number;
  lastX: number;
  lastT: number;
  vx: number;
  side: Focus;
  mode: null | 'flip' | 'pan' | 'none';
  dir?: 1 | -1;
};

export function Notebook({ sheets, onPageChange }: { sheets: Sheet[]; onPageChange?: (label: string) => void }) {
  const S = sheets.length;
  const [turned, setTurned] = useState(0);
  const [flip, setFlip] = useState<Flip | null>(null);
  const [focus, setFocus] = useState<Focus>('right');
  const progress = useMotionValue(0);
  const camX = useMotionValue(-(W + G) / 2);
  const busy = useRef(false);
  const drag = useRef<DragState | null>(null);
  const spineRef = useRef<HTMLDivElement>(null);
  const rightPageRef = useRef<HTMLDivElement>(null);
  const castLeft = useRef<HTMLDivElement>(null);
  const castRight = useRef<HTMLDivElement>(null);
  const { fs, mobile } = useBookSize();
  const reduce = useReducedMotion();
  const camEm = useEmTemplate(camX);

  const maxTurned = S - 1; // la última hoja no se pasa: queda a la derecha

  // --- qué hay en cada pila -------------------------------------------
  const leftCount = flip ? (flip.dir === 1 ? turned : turned - 1) : turned;
  const rightFirst = flip ? (flip.dir === 1 ? turned + 1 : turned) : turned;
  const rightCount = S - rightFirst;
  const tL = leftThickness(leftCount);
  const tR = rightThickness(rightCount);
  const leftTop = leftCount > 0 ? sheets[leftCount - 1].back : null;
  const rightTop = rightFirst < S ? sheets[rightFirst].front : null;

  // --- cámara ----------------------------------------------------------
  const camTarget = useCallback(
    (t: number, f: Focus) => {
      if (t === 0) return -(W + G) / 2; // cerrado: la tapa queda en el centro
      if (!mobile) return 0;
      return f === 'left' ? (W + G) / 2 : -(W + G) / 2;
    },
    [mobile],
  );
  const moveCam = useCallback(
    (t: number, f: Focus, instant = false) => {
      animate(camX, camTarget(t, f), instant || reduce ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 22 });
    },
    [camX, camTarget, reduce],
  );
  useLayoutEffect(() => {
    if (!flip) moveCam(turned, focus);
  }, [turned, focus, flip, moveCam]);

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

  // --- anunciar la página ----------------------------------------------
  const label =
    turned === 0
      ? sheets[0].front.label
      : mobile
        ? (focus === 'left' ? sheets[turned - 1].back : sheets[turned].front).label
        : `${sheets[turned - 1].back.label} · ${sheets[turned].front.label}`;
  useEffect(() => onPageChange?.(label), [label, onPageChange]);

  // --- pasar hojas -----------------------------------------------------
  const startFlip = useCallback(
    (dir: 1 | -1) => {
      const sheet = dir === 1 ? turned : turned - 1;
      progress.set(dir === 1 ? 0 : 1);
      setFlip({ sheet, dir });
      busy.current = true;
    },
    [turned, progress],
  );

  const finishFlip = useCallback(
    (dir: 1 | -1, completed: boolean) => {
      setFlip(null);
      busy.current = false;
      if (completed) {
        setTurned((t) => t + dir);
        setFocus(dir === 1 ? 'left' : 'right');
      }
      progress.set(0);
    },
    [progress],
  );

  const runFlip = useCallback(
    async (dir: 1 | -1, duration = 0.95) => {
      startFlip(dir);
      // la cámara se mueve al abrir o cerrar la tapa
      const nextTurned = turned + dir;
      animate(camX, camTarget(nextTurned, dir === 1 ? 'left' : 'right'), reduce ? { duration: 0 } : { duration: duration * 1.05, ease: [0.4, 0, 0.2, 1] });
      await animate(progress, dir === 1 ? 1 : 0, reduce ? { duration: 0 } : { duration, ease: [0.42, 0.02, 0.2, 1] });
      finishFlip(dir, true);
    },
    [startFlip, finishFlip, progress, camX, camTarget, turned, reduce],
  );

  const next = useCallback(() => {
    if (busy.current) return;
    if (mobile && turned > 0 && focus === 'left') return setFocus('right');
    if (turned < maxTurned) runFlip(1);
  }, [mobile, turned, focus, maxTurned, runFlip]);

  const prev = useCallback(() => {
    if (busy.current) return;
    if (mobile && turned > 0 && focus === 'right') return setFocus('left');
    if (turned > 0) runFlip(-1);
  }, [mobile, turned, focus, runFlip]);

  const jumpTo = useCallback(
    async (target: number) => {
      if (busy.current) return;
      target = Math.max(0, Math.min(maxTurned, target));
      // se pasan las hojas una por una, rápido, como hojeando
      let t = turned;
      while (t !== target) {
        const dir = target > t ? 1 : -1;
        setTurned(t);
        await new Promise((r) => requestAnimationFrame(r));
        await runFlipFrom(t, dir as 1 | -1);
        t += dir;
      }
      setFocus('left');
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [turned, maxTurned],
  );

  // versión de runFlip que no depende del estado de React (para hojear varias)
  const runFlipFrom = async (from: number, dir: 1 | -1) => {
    progress.set(dir === 1 ? 0 : 1);
    setFlip({ sheet: dir === 1 ? from : from - 1, dir });
    busy.current = true;
    animate(camX, camTarget(from + dir, 'left'), reduce ? { duration: 0 } : { duration: 0.45 });
    await animate(progress, dir === 1 ? 1 : 0, reduce ? { duration: 0 } : { duration: 0.5, ease: [0.4, 0.05, 0.25, 1] });
    setFlip(null);
    setTurned(from + dir);
    busy.current = false;
  };

  // solo en desarrollo: permite congelar la animación para revisarla
  useEffect(() => {
    if (import.meta.env.DEV) (window as unknown as { __cuaderno: unknown }).__cuaderno = { progress, startFlip };
  }, [progress, startFlip]);

  // teclado
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea, select')) return;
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
    return { x: s.left + s.width / 2, w: r.right - (s.left + s.width / 2) };
  };

  const onPointerDown = (e: RPointerEvent) => {
    if (busy.current || e.button !== 0) return;
    const g = spineGeom();
    if (!g) return;
    drag.current = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      t0: performance.now(),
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

    if (d.mode === null) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) {
        if (Math.abs(dy) > 12) d.mode = 'none';
        return;
      }
      if (d.side === 'right' && dx < 0 && turned < maxTurned) {
        d.mode = 'flip';
        d.dir = 1;
        startFlip(1);
      } else if (d.side === 'left' && dx > 0 && turned > 0) {
        d.mode = 'flip';
        d.dir = -1;
        startFlip(-1);
      } else if (mobile && turned > 0) {
        d.mode = 'pan';
      } else {
        d.mode = 'none';
      }
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }

    if (d.mode === 'flip') {
      const g = spineGeom();
      if (!g) return;
      // la punta de la hoja sigue al dedo: x = lomo + ancho·cos(θ)
      const rel = Math.max(-1, Math.min(1, (e.clientX - g.x) / g.w));
      progress.set(Math.acos(rel) / Math.PI);
      const p = progress.get();
      animate(camX, d.dir === 1 ? camTarget(turned, 'right') + (camTarget(turned + 1, 'left') - camTarget(turned, 'right')) * p : camTarget(turned, 'left') + (camTarget(turned - 1, 'right') - camTarget(turned, 'left')) * (1 - p), { duration: 0 });
    }
  };

  const onPointerUp = async (e: RPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId) return;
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
    const finalTurned = completed ? turned + d.dir : turned;
    const finalFocus: Focus = completed ? (d.dir === 1 ? 'left' : 'right') : d.dir === 1 ? 'right' : 'left';
    animate(camX, camTarget(finalTurned, finalFocus), { type: 'spring', stiffness: 140, damping: 24 });
    await animate(progress, target, reduce ? { duration: 0 } : { type: 'spring', stiffness: 90, damping: 17, restDelta: 0.001 });
    finishFlip(d.dir, completed);
  };

  // --- dibujo ------------------------------------------------------------
  const zTop = Math.max(tL, tR, rightThickness(S)) + 0.45;
  const leaf = flip ? sheets[flip.sheet] : null;
  // la hoja sale de encima de la pila derecha y llega encima de la izquierda
  const zFrom = tR;
  const zTo = tL;

  return (
    <NotebookContext.Provider value={{ jumpTo }}>
      <div className="stage" style={{ fontSize: `${fs}px` }} data-mobile={mobile || undefined}>
        <motion.div className="camera" style={{ translateX: camEm }}>
          <div
            className="book"
            style={{ width: `${2 * W + G}em`, height: `${H}em` }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div className="book__shadow" />
            <Stack ref={castLeft} side="left" thickness={tL} top={leftTop?.node} board={leftCount > 0} />
            <div className="book__spine" ref={spineRef} style={{ left: `${W}em`, width: `${G}em` }} />
            <div className="book__right-ref" ref={rightPageRef} style={{ left: `${W + G}em`, width: `${W}em` }} />
            <Stack ref={castRight} side="right" thickness={tR} top={rightTop?.node} board />
            {leaf && flip && (
              <Leaf
                key={`${flip.sheet}-${flip.dir}`}
                front={leaf.front.node}
                back={leaf.back.node}
                progress={progress}
                zFrom={zFrom}
                zTo={zTo}
              />
            )}
            <Spiral z={zTop} />
          </div>
        </motion.div>
      </div>
      <nav className="controls" aria-label="Hojas del cuaderno">
        <button className="controls__btn" type="button" onClick={prev} disabled={turned === 0 && !flip}>
          {mobile && turned > 0 && focus === 'right' ? 'Página anterior' : turned === 1 && (!mobile || focus === 'left') ? 'Cerrar el cuaderno' : 'Hoja anterior'}
        </button>
        <p className="controls__label" aria-live="polite">
          {label}
        </p>
        <button className="controls__btn controls__btn--main" type="button" onClick={next} disabled={turned >= maxTurned && (!mobile || focus === 'right')}>
          {turned === 0 ? 'Abrir el cuaderno' : mobile && focus === 'left' ? 'Página siguiente' : 'Pasar la hoja'}
        </button>
      </nav>
    </NotebookContext.Provider>
  );
}

/** motion no conoce "em" para x, así que se arma el texto a mano. */
function useEmTemplate(v: ReturnType<typeof useMotionValue<number>>) {
  const out = useMotionValue(`${v.get()}em`);
  useMotionValueEvent(v, 'change', (n) => out.set(`${n}em`));
  return out;
}
