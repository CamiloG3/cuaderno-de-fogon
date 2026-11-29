import { useState } from 'react';
import { useNotebook } from '../notebook/Notebook';
import { LIBRETA, useDims } from '../notebook/geometry';
import { Paper } from './Paper';

/** Dibujos del estampado de la tapa: mazorca, ají, arepa y plátano. */
function Estampado() {
  return (
    <svg className="portada__estampado" aria-hidden="true">
      <defs>
        <pattern id="comida" width="120" height="120" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
          <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            {/* mazorca */}
            <g transform="translate(22 18)">
              <ellipse cx="10" cy="20" rx="8" ry="17" />
              <path d="M4 10h12M3 17h14M3 24h14M5 31h10M10 4v32" strokeWidth="1.3" />
              <path d="M2 30c-6 6-6 12-2 16M18 30c6 6 6 12 2 16" />
            </g>
            {/* ají */}
            <g transform="translate(78 22)">
              <path d="M6 4c4-2 7 0 7 4 0 10-4 20-12 26 6-8 6-18 1-26 1-2 2-3 4-4z" />
              <path d="M8 4c0-3 2-5 5-4" />
            </g>
            {/* arepa */}
            <g transform="translate(70 76)">
              <circle cx="15" cy="15" r="14" />
              <path d="M8 11l3 2M18 8l2 3M20 19l3 1M10 20l2 2" strokeWidth="1.6" />
            </g>
            {/* plátano */}
            <g transform="translate(10 76)">
              <path d="M2 10c8 18 30 22 42 10-12 4-30 0-38-14z" />
              <path d="M2 10l-2-4" />
            </g>
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#comida)" />
    </svg>
  );
}

/** Tapa delantera: cartón estampado con la etiqueta de Nombre, Materia y Curso. */
export function Portada() {
  return (
    <div className="board board--front">
      <Estampado />
      <div className="etiqueta">
        <p className="etiqueta__campo">
          <span>Nombre</span>
          <strong className="etiqueta__titulo">Cuaderno de fogón</strong>
        </p>
        <p className="etiqueta__campo">
          <span>Materia</span>
          <em>Recetas de la casa</em>
        </p>
        <p className="etiqueta__campo">
          <span>Curso</span>
          <em>Colombia entera</em>
        </p>
      </div>
      <p className="portada__marca">100 hojas cuadriculadas</p>
      <div className="shade" />
    </div>
  );
}

/** Revés de la tapa: cartón por dentro, con el índice pegado con cinta. */
export function InteriorPortada({ entradas }: { entradas: { nombre: string; folio: number; hoja: number }[] }) {
  const { jumpTo } = useNotebook();
  return (
    <div className="board board--inside">
      <div className="nota-indice">
        <span className="cinta cinta--a" aria-hidden="true" />
        <span className="cinta cinta--b" aria-hidden="true" />
        <h2 className="titulo titulo--chico">
          <span>Índice</span>
        </h2>
        <ul className="indice">
          {entradas.map((e) => (
            <li key={e.nombre}>
              <button type="button" onClick={() => jumpTo(e.hoja)}>
                <span className="indice__nombre">{e.nombre}</span>
                <span className="indice__puntos" />
                <small>pág. {e.folio}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <p className="board__pertenece">
        Este cuaderno es de <span>todos los que cocinan</span>
      </p>
      <div className="shade" />
    </div>
  );
}

/** Primera hoja: cómo se usa el cuaderno. */
export function Presentacion({ folio }: { folio: number }) {
  const libreta = useDims() === LIBRETA;
  return (
    <Paper side="right" folio={folio} fecha="">
      <h2 className="titulo">
        <span>Para empezar</span>
      </h2>
      <p>
        Aquí se juntan las recetas que se cocinan en las casas de Colombia, contadas por quienes las aprendieron de
        alguien.
      </p>
      {libreta ? (
        <p>
          Cada receta ocupa cuatro páginas: de dónde viene y quién la enseñó, lo que se necesita, cómo se hace y el
          secreto de la casa.
        </p>
      ) : (
        <p>
          Cada receta ocupa dos páginas. A la izquierda está de dónde viene, quién la enseñó y lo que se necesita. A la
          derecha, cómo se hace y el secreto de la casa.
        </p>
      )}
      <p className="lapiz">
        {libreta
          ? 'Para pasar la hoja, deslízala con el dedo hacia la izquierda.'
          : 'Para pasar la hoja, arrástrala desde la esquina o usa las flechas del teclado.'}
      </p>
      <p className="lapiz">Las pestañas de colores en el borde marcan la región.</p>
      <div className="flecha-dibujada" aria-hidden="true">
        <svg viewBox="0 0 120 60" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="M110 8C80 50 40 54 10 36" />
          <path d="M10 36l14-2M10 36l6 12" />
        </svg>
      </div>
    </Paper>
  );
}

/** Página que invita a escribir una receta. */
export function Invitacion({ folio }: { folio: number }) {
  const [aviso, setAviso] = useState('');
  return (
    <Paper side="left" folio={folio} fecha="">
      <div className="vacia">
        <h2 className="titulo titulo--medio">
          <span>Esta hoja está esperando una receta.</span>
        </h2>
        <p>¿Cuál es el plato que solo se hace en tu casa? Cuéntanos quién te lo enseñó y cuál es su secreto.</p>
        <div>
          <button className="btn-tinta" type="button" onClick={() => setAviso('El formulario se conecta en el siguiente paso.')}>
            Escribir mi receta
          </button>
        </div>
        <p className="aviso" role="status">
          {aviso}
        </p>
      </div>
    </Paper>
  );
}

/** Hoja en blanco, para el final del cuaderno. */
export function EnBlanco({ side, folio }: { side: 'left' | 'right'; folio?: number }) {
  return <Paper side={side} folio={folio} />;
}
