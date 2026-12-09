/**
 * Dibujos de ingredientes colombianos, hechos como una impresión a dos
 * tintas: primero los rellenos de color y encima el contorno, un poco corrido,
 * como pasa en la serigrafía y en las envolturas de tienda.
 */
import type { CSSProperties } from 'react';

type Tintas = {
  contorno: string;
  maiz: string;
  maizOscuro: string;
  aji: string;
  hoja: string;
  hojaClara: string;
  crema: string;
  tostado: string;
  flor: string;
};

const TAPA: Tintas = {
  contorno: '#14301f',
  maiz: '#e8b13a',
  maizOscuro: '#c98f1c',
  aji: '#c8402c',
  hoja: '#7fa65a',
  hojaClara: '#a9c27d',
  crema: '#f4e7c6',
  tostado: '#b07a36',
  flor: '#fbf6ea',
};

const PAPEL: Tintas = {
  contorno: '#2f5d3a',
  maiz: '#f0cf7e',
  maizOscuro: '#d7a944',
  aji: '#c8402c',
  hoja: '#b9d0a1',
  hojaClara: '#d6e3c5',
  crema: '#f6ead0',
  tostado: '#caa06a',
  flor: '#ffffff',
};

/* ----- piezas sueltas: cada una dibuja relleno o contorno ----- */

type Pieza = { t: Tintas; linea?: boolean };

function Mazorca({ t, linea }: Pieza) {
  const f = (c: string) => (linea ? 'none' : c);
  const s = linea ? t.contorno : 'none';
  return (
    <g fill="none" stroke={s} strokeWidth={linea ? 1.6 : 0} strokeLinejoin="round" strokeLinecap="round">
      <path d="M10 44C2 56 4 72 14 80C12 66 14 56 18 48Z" fill={f(t.hoja)} />
      <path d="M26 44C34 56 32 72 22 80C24 66 22 56 18 48Z" fill={f(t.hojaClara)} />
      <ellipse cx="18" cy="26" rx="10" ry="24" fill={f(t.maiz)} />
      {!linea && (
        <g stroke={t.maizOscuro} strokeWidth="1.1">
          {[9, 14, 19, 24, 29, 34, 39, 44].map((y) => (
            <path key={y} d={`M${10 + Math.abs(26 - y) * 0.12} ${y}H${26 - Math.abs(26 - y) * 0.12}`} />
          ))}
          <path d="M14 4V48M22 4V48" />
        </g>
      )}
    </g>
  );
}

function Aji({ t, linea }: Pieza) {
  const s = linea ? t.contorno : 'none';
  return (
    <g stroke={s} strokeWidth={linea ? 1.6 : 0} strokeLinejoin="round" strokeLinecap="round" fill="none">
      <path d="M8 8C16 4 22 9 20 20C18 38 10 54-2 62C8 48 8 30 3 17C3 12 5 9 8 8Z" fill={linea ? 'none' : t.aji} />
      <path d="M3 9C5 2 15 1 19 6C14 9 8 10 3 9Z" fill={linea ? 'none' : t.hoja} />
      <path d="M11 3C11-3 15-6 20-5" stroke={linea ? t.contorno : t.hoja} strokeWidth="2" />
      {!linea && <path d="M13 14C14 24 12 34 8 42" stroke="rgba(255,255,255,.45)" strokeWidth="1.6" />}
    </g>
  );
}

function Platano({ t, linea }: Pieza) {
  const s = linea ? t.contorno : 'none';
  return (
    <g stroke={s} strokeWidth={linea ? 1.6 : 0} strokeLinejoin="round" fill="none">
      <path d="M0 12C12 38 48 44 70 22C52 32 20 28 6 4Z" fill={linea ? 'none' : t.maiz} />
      {!linea && <path d="M8 12C22 29 44 33 63 24" stroke={t.maizOscuro} strokeWidth="1.2" />}
      <circle cx="3" cy="7" r="2.4" fill={linea ? 'none' : t.tostado} />
      <circle cx="69" cy="22" r="2" fill={linea ? 'none' : t.tostado} />
    </g>
  );
}

function Arepa({ t, linea }: Pieza) {
  return (
    <g stroke={linea ? t.contorno : 'none'} strokeWidth={linea ? 1.6 : 0} fill="none">
      <circle cx="16" cy="16" r="15" fill={linea ? 'none' : t.crema} />
      {!linea && (
        <g fill={t.tostado} opacity=".75">
          <ellipse cx="10" cy="11" rx="3" ry="1.6" transform="rotate(-20 10 11)" />
          <ellipse cx="21" cy="9" rx="2.4" ry="1.3" />
          <ellipse cx="22" cy="21" rx="3.2" ry="1.6" transform="rotate(25 22 21)" />
          <ellipse cx="11" cy="22" rx="2" ry="1.2" />
        </g>
      )}
    </g>
  );
}

/** Flor de guascas: cinco pétalos blancos y centro amarillo. */
function Guasca({ t, linea }: Pieza) {
  return (
    <g stroke={linea ? t.contorno : 'none'} strokeWidth={linea ? 1.1 : 0} fill="none">
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-4.6" rx="2.5" ry="4.4" transform={`rotate(${a})`} fill={linea ? 'none' : t.flor} />
      ))}
      <circle r="2.4" fill={linea ? 'none' : t.maiz} />
    </g>
  );
}

function Cilantro({ t, linea }: Pieza) {
  return (
    <g
      stroke={linea ? t.contorno : 'none'}
      strokeWidth={linea ? 1.3 : 0}
      strokeLinejoin="round"
      strokeLinecap="round"
      fill="none"
    >
      <path d="M0 0C-6-4-8-12-2-16C0-12 2-12 4-16C10-12 8-4 0 0Z" fill={linea ? 'none' : t.hoja} />
      <path d="M0 0C4 8 4 16 0 26" stroke={linea ? t.contorno : t.hoja} strokeWidth="1.4" />
      <path d="M2 12C8 8 14 10 14 16C10 18 4 16 2 12Z" fill={linea ? 'none' : t.hojaClara} />
    </g>
  );
}

function Hoja({ t, linea }: Pieza) {
  return (
    <g stroke={linea ? t.contorno : 'none'} strokeWidth={linea ? 1.5 : 0} strokeLinejoin="round" fill="none">
      <path d="M0 0C10-14 30-16 46-4C30 2 12 4 0 0Z" fill={linea ? 'none' : t.hoja} />
      <path d="M2 0C16-4 30-6 44-4" stroke={linea ? t.contorno : t.hojaClara} strokeWidth="1.1" />
    </g>
  );
}

/* ----- composiciones ----- */

type Colocada = { C: (p: Pieza) => JSX.Element; x: number; y: number; r?: number; s?: number };

function Composicion({
  piezas,
  t,
  corrido = [1.3, 0.9],
}: {
  piezas: Colocada[];
  t: Tintas;
  corrido?: [number, number];
}) {
  const capa = (linea: boolean) =>
    piezas.map(({ C, x, y, r = 0, s = 1 }, i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
        <C t={t} linea={linea} />
      </g>
    ));
  return (
    <>
      <g>{capa(false)}</g>
      <g transform={`translate(${corrido[0]} ${corrido[1]})`}>{capa(true)}</g>
    </>
  );
}

const MOSAICO: Colocada[] = [
  { C: Mazorca, x: 16, y: 8, r: -14 },
  { C: Aji, x: 96, y: 10, r: 22 },
  { C: Platano, x: 74, y: 108, r: -10 },
  { C: Arepa, x: 10, y: 112 },
  { C: Guasca, x: 70, y: 64 },
  { C: Guasca, x: 150, y: 52, s: 0.8 },
  { C: Guasca, x: 132, y: 160, s: 0.9 },
  { C: Guasca, x: 46, y: 96, s: 0.7 },
  { C: Cilantro, x: 140, y: 104, r: 28 },
  { C: Hoja, x: 100, y: 74, r: -34 },
];

/** Estampado de la tapa: un mosaico de ingredientes que se repite. */
export function EstampadoTapa({ id = 'tapa' }: { id?: string }) {
  return (
    <svg className="estampado" aria-hidden="true">
      <defs>
        <pattern
          id={`mosaico-${id}`}
          width="180"
          height="180"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-8) scale(.92)"
        >
          <Composicion piezas={MOSAICO} t={TAPA} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#mosaico-${id})`} />
    </svg>
  );
}

/** Guardas: el papel estampado del revés de las tapas, a una sola tinta. */
export function EstampadoGuardas({ id = 'guardas' }: { id?: string }) {
  const una: Tintas = {
    ...PAPEL,
    maiz: 'none',
    maizOscuro: '#2f5d3a',
    aji: 'none',
    hoja: 'none',
    hojaClara: 'none',
    crema: 'none',
    tostado: '#2f5d3a',
    flor: 'none',
  };
  return (
    <svg className="estampado estampado--guardas" aria-hidden="true">
      <defs>
        <pattern
          id={`guardas-${id}`}
          width="120"
          height="120"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(12) scale(.7)"
        >
          <Composicion
            piezas={[
              { C: Aji, x: 14, y: 8, r: 20 },
              { C: Guasca, x: 76, y: 22 },
              { C: Cilantro, x: 80, y: 82, r: -20 },
              { C: Guasca, x: 24, y: 92, s: 0.8 },
            ]}
            t={una}
            corrido={[0, 0]}
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#guardas-${id})`} />
    </svg>
  );
}

/** Ramillete para la esquina de una página impresa. */
export function Ramillete({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg className={`ramillete ${className}`} style={style} viewBox="-6 -6 132 112" aria-hidden="true">
      <Composicion
        piezas={[
          { C: Hoja, x: 0, y: 30, r: -18, s: 1.25 },
          { C: Hoja, x: 4, y: 44, r: 16, s: 1 },
          { C: Cilantro, x: 62, y: 30, r: 40, s: 1.1 },
          { C: Aji, x: 70, y: 4, r: 60, s: 0.75 },
          { C: Guasca, x: 50, y: 14, s: 1.1 },
          { C: Guasca, x: 30, y: 60, s: 0.85 },
          { C: Guasca, x: 98, y: 50, s: 0.7 },
          { C: Cilantro, x: 14, y: 70, r: -30, s: 0.8 },
        ]}
        t={PAPEL}
      />
    </svg>
  );
}

/** Florecita impresa en cada esquina del marco de la página. */
export function FlorEsquina({ className }: { className: string }) {
  return (
    <svg className={`flor-esquina ${className}`} viewBox="-12 -12 24 24" aria-hidden="true">
      <Composicion piezas={[{ C: Guasca, x: 0, y: 0, s: 1.05 }]} t={PAPEL} corrido={[0.7, 0.5]} />
    </svg>
  );
}

/** Hojita que acompaña el número de página. */
export function Hojita() {
  return (
    <svg className="hojita" viewBox="0 0 24 12" aria-hidden="true">
      <path d="M1 6C6-1 16-1 23 6C16 12 6 12 1 6Z" fill="#b9d0a1" stroke="#2f5d3a" strokeWidth="1.2" />
      <path d="M2 6H21" stroke="#2f5d3a" strokeWidth=".8" />
    </svg>
  );
}

/** Clip de alambre para sujetar la ficha del secreto. */
export function Clip() {
  return (
    <svg className="clip" viewBox="0 0 22 60" aria-hidden="true">
      <path
        d="M6 44V12a5 5 0 0 1 10 0v38a8 8 0 0 1-16 0V16"
        fill="none"
        stroke="#8c949a"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M6 44V12a5 5 0 0 1 10 0v38a8 8 0 0 1-16 0V16"
        fill="none"
        stroke="#e6eaec"
        strokeWidth=".9"
        strokeLinecap="round"
      />
    </svg>
  );
}
