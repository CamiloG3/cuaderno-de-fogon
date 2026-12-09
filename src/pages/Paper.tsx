import type { ReactNode } from 'react';
import { FlorEsquina, Hojita, Ramillete } from './Ilustraciones';

type Props = {
  /** la página derecha tiene el lomo a la izquierda, y al revés */
  side: 'left' | 'right';
  children?: ReactNode;
  folio?: number;
  /** ramillete impreso en una esquina */
  adorno?: boolean;
  className?: string;
};

/**
 * Página impresa del recetario: papel de algodón con fibra, un marco fino
 * impreso en verde y un ramillete en la esquina. Lo impreso va en Literata;
 * lo que escribe cada familia va a mano encima.
 */
export function Paper({ side, children, folio, adorno = false, className = '' }: Props) {
  return (
    <div className={`paper paper--${side} ${className}`}>
      <div className="paper__marco" aria-hidden="true">
        <FlorEsquina className="flor-esquina--a" />
        <FlorEsquina className="flor-esquina--b" />
        <FlorEsquina className="flor-esquina--c" />
        <FlorEsquina className="flor-esquina--d" />
      </div>
      {adorno && <Ramillete className={`ramillete--${side}`} />}
      <div className="paper__body">{children}</div>
      {folio !== undefined && (
        <div className="paper__folio">
          <Hojita />
          <span>{folio}</span>
          <Hojita />
        </div>
      )}
      <div className="shade" />
    </div>
  );
}

/** Convierte [[tachado|corregido]] en tachón y corrección en rojo. */
export function Escrito({ texto }: { texto: string }) {
  const partes = texto.split(/(\[\[[^\]]+\]\])/g);
  return (
    <>
      {partes.map((p, i) => {
        const m = p.match(/^\[\[([^|]+)\|([^\]]+)\]\]$/);
        if (!m) return <span key={i}>{p}</span>;
        return (
          <span key={i}>
            <s>{m[1]}</s> <span className="corr">{m[2]}</span>
          </span>
        );
      })}
    </>
  );
}

/** Casilla impresa, marcada a mano si corresponde. */
export function Casilla({ label, marcada }: { label: string; marcada: boolean }) {
  return (
    <span className="casilla">
      <span className="casilla__caja" aria-hidden="true">
        {marcada && (
          <svg viewBox="0 0 20 20">
            <path
              d="M3 11c3 2 4 4 5 6 3-7 7-12 11-15"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        )}
      </span>
      <span className={marcada ? 'casilla__label casilla__label--si' : 'casilla__label'}>{label}</span>
      {marcada && <span className="visually-hidden">(marcada)</span>}
    </span>
  );
}
