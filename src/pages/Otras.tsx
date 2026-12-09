import { useState } from 'react';
import { useNotebook } from '../notebook/Notebook';
import { LIBRETA, useDims } from '../notebook/geometry';
import { EstampadoGuardas, EstampadoTapa, Ramillete } from './Ilustraciones';
import { Paper } from './Paper';

/**
 * Tapa delantera: tela verde estampada con ingredientes, un lomo forrado en
 * mantel de cuadros y, al centro, la etiqueta ovalada con el título.
 */
export function Portada() {
  return (
    <div className="board board--front">
      <EstampadoTapa />
      <div className="tapa__cuadros" aria-hidden="true" />
      <div className="tapa__sello">
        <div className="sello">
          <p className="sello__pre">Recetario de las casas de Colombia</p>
          <h2 className="sello__titulo">
            Cuaderno
            <span className="sello__de">de</span>
            fogón
          </h2>
          <p className="sello__adorno" aria-hidden="true">
            ✻
          </p>
        </div>
        <p className="banda">Lo que se cocina en casa, contado por quien lo aprendió</p>
      </div>
      <p className="tapa__pie">Tomo I · Colombia entera</p>
      <div className="shade" />
    </div>
  );
}

/** Revés de la tapa: las guardas estampadas y, pegada encima, la lámina del índice. */
export function InteriorPortada({ entradas }: { entradas: { nombre: string; folio: number; hoja: number }[] }) {
  const { jumpTo } = useNotebook();
  return (
    <div className="board board--inside">
      <div className="guardas">
        <EstampadoGuardas />
        <div className="lamina">
          <p className="impreso lamina__pre">Contenido</p>
          <h2 className="lamina__titulo">Índice</h2>
          <ul className="indice">
            {entradas.map((e) => (
              <li key={e.nombre}>
                <button type="button" onClick={() => jumpTo(e.hoja)}>
                  <span className="indice__nombre">{e.nombre}</span>
                  <span className="indice__puntos" />
                  <span className="indice__folio">{e.folio}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="lamina__exlibris">
            <span className="impreso">Este libro es de</span>
            <span className="mano">todos los que cocinan</span>
          </p>
        </div>
      </div>
      <div className="shade" />
    </div>
  );
}

/** Primera página: cómo se usa el recetario. */
export function Presentacion({ folio }: { folio: number }) {
  const libreta = useDims() === LIBRETA;
  return (
    <Paper side="right" folio={folio} adorno className="presentacion">
      <p className="impreso">Antes de empezar</p>
      <h2 className="titulo titulo--seccion">Un libro que se escribe entre todos</h2>
      <p className="imprenta">
        Aquí se juntan las recetas que se cocinan en las casas de Colombia, contadas por quienes las aprendieron de
        alguien: una abuela, un papá, la vecina que no le dice a nadie cuánto comino le echa.
      </p>
      {libreta ? (
        <p className="imprenta">
          Cada receta ocupa cuatro páginas: de dónde viene y quién la enseñó, lo que se necesita, cómo se hace y el
          secreto de la casa.
        </p>
      ) : (
        <p className="imprenta">
          Cada receta ocupa dos páginas. A la izquierda está de dónde viene, quién la enseñó y lo que se necesita. A la
          derecha, cómo se hace y el secreto de la casa.
        </p>
      )}
      <p className="nota-mano">
        {libreta
          ? 'Para pasar la hoja, deslízala con el dedo hacia la izquierda.'
          : 'Para pasar la hoja, arrástrala desde la esquina o usa las flechas del teclado.'}
      </p>
      <Ramillete className="ramillete--vineta" />
    </Paper>
  );
}

/** Página impresa en blanco que invita a escribir una receta. */
export function Invitacion({ folio }: { folio: number }) {
  const [aviso, setAviso] = useState('');
  return (
    <Paper side="left" folio={folio} className="invitacion">
      <p className="impreso">Receta n.º ___</p>
      <h2 className="titulo titulo--seccion">Esta página está esperando una receta</h2>
      <p className="imprenta">
        ¿Cuál es el plato que solo se hace en tu casa? Cuéntanos quién te lo enseñó y cuál es su secreto, y lo
        imprimimos aquí.
      </p>
      <div className="renglones renglones--vacios" aria-hidden="true" />
      <div className="invitacion__accion">
        <button
          className="btn-sello"
          type="button"
          onClick={() => setAviso('El formulario se conecta en el siguiente paso.')}
        >
          Escribir mi receta
        </button>
        <p className="aviso" role="status">
          {aviso}
        </p>
      </div>
    </Paper>
  );
}

/** Página para notas, al final del libro. */
export function EnBlanco({ side, folio }: { side: 'left' | 'right'; folio?: number }) {
  return (
    <Paper side={side} folio={folio} adorno={side === 'right'} className="en-blanco">
      <p className="impreso">Notas de cocina</p>
      <div className="renglones renglones--vacios renglones--largos" aria-hidden="true" />
    </Paper>
  );
}
