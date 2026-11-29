import type { CSSProperties, ReactNode } from 'react';

type Props = {
  /** la hoja derecha tiene el espiral a la izquierda, y al revés */
  side: 'left' | 'right';
  children?: ReactNode;
  folio?: number;
  fecha?: string;
  /** pestaña de color en el borde, una por región */
  tab?: { label: string; fondo: string; texto: string; top: number };
  className?: string;
};

/** Hoja de cuaderno cuadriculada con margen rojo y huecos del espiral. */
export function Paper({ side, children, folio, fecha, tab, className = '' }: Props) {
  return (
    <div className={`paper paper--${side} ${className}`}>
      <div className="paper__holes" />
      {tab && (
        <div
          className="paper__tab"
          style={{ top: `${tab.top}em`, background: tab.fondo, color: tab.texto } as CSSProperties}
        >
          {tab.label}
        </div>
      )}
      {fecha !== undefined && (
        <div className="paper__fecha">
          Fecha <span>{fecha}</span>
        </div>
      )}
      <div className="paper__body">{children}</div>
      {folio !== undefined && <div className="paper__folio">pág. {folio}</div>}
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
