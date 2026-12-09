import { colorPorDefecto, coloresRegion, type Receta } from '../data/recetas';
import { Clip } from './Ilustraciones';
import { Casilla, Escrito, Paper } from './Paper';

/** Partes de una receta. En computador van de a dos por página; en el de bolsillo, una por página. */
export type Seccion = 'encabezado' | 'ingredientes' | 'pasos' | 'secreto';

function FichaDatos({ r }: { r: Receta }) {
  return (
    <div className="ficha-datos">
      <div>
        <span className="impreso">Porciones</span>
        <span className="mano">{r.porciones}</span>
      </div>
      <div>
        <span className="impreso">Tiempo</span>
        <span className="mano">{r.tiempo ?? '—'}</span>
      </div>
      <div className="ficha-datos__ocasion">
        <span className="impreso">Se hace</span>
        <span className="casillas">
          <Casilla label="a diario" marcada={r.ocasion === 'diario'} />
          <Casilla label="el domingo" marcada={r.ocasion === 'domingo'} />
          <Casilla label="de fiesta" marcada={r.ocasion === 'fiesta'} />
        </span>
      </div>
    </div>
  );
}

function Encabezado({ r, numero, conFicha }: { r: Receta; numero: number; conFicha: boolean }) {
  const region = coloresRegion[r.departamento] ?? colorPorDefecto;
  return (
    <>
      <div className="encabezado">
        <p className="impreso impreso--numero">Receta n.º {numero}</p>
        <p className="region">
          <span className="region__punto" style={{ background: region.fondo }} aria-hidden="true" />
          <span className="mano">
            {r.municipio}, {r.departamento}
          </span>
        </p>
      </div>
      <h2 className="titulo">{r.nombre}</h2>
      <div className="cabeza">
        <div>
          {r.apodo && <p className="mano mano--suave apodo">{r.apodo}</p>}
          {r.historia && (
            <>
              <p className="impreso impreso--etiqueta">Quién la enseñó</p>
              <p className="mano renglones">{r.historia}</p>
            </>
          )}
        </div>
        {r.foto && (
          <figure className="foto">
            <img src={r.foto.src} alt={r.foto.alt} draggable={false} decoding="sync" />
            <span className="esquinero esquinero--a" aria-hidden="true" />
            <span className="esquinero esquinero--b" aria-hidden="true" />
            <span className="esquinero esquinero--c" aria-hidden="true" />
            <span className="esquinero esquinero--d" aria-hidden="true" />
            <figcaption className="credito">
              <a href={r.foto.url} target="_blank" rel="noopener noreferrer">
                {r.foto.credito}
              </a>
            </figcaption>
          </figure>
        )}
      </div>

      {conFicha && <FichaDatos r={r} />}
    </>
  );
}

function Ingredientes({ r, primero, conFicha }: { r: Receta; primero: boolean; conFicha: boolean }) {
  return (
    <>
      {conFicha && <FichaDatos r={r} />}
      <p className={`impreso impreso--etiqueta${primero ? ' impreso--primero' : ''}`}>Lo que se necesita</p>
      <ul className="ingr mano renglones">
        {r.ingredientes.map((i, k) => (
          <li key={k}>
            {i.cantidad && <span className="cant">{i.cantidad}</span>} {i.item}
          </li>
        ))}
      </ul>
    </>
  );
}

function Pasos({ r }: { r: Receta }) {
  return (
    <>
      <p className="impreso impreso--etiqueta impreso--primero">Cómo se hace</p>
      <ol className="pasos">
        {r.pasos.map((p, k) => (
          <li key={k}>
            <span className="pasos__n" aria-hidden="true">
              {k + 1}
            </span>
            <p className="mano renglones">
              <Escrito texto={p} />
            </p>
          </li>
        ))}
      </ol>
    </>
  );
}

function Secreto({ r }: { r: Receta }) {
  return (
    <div className="cierre">
      {r.secreto && (
        <div className="secreto-wrap">
          <Clip />
          <div className="secreto">
            <p className="impreso secreto__titulo">El secreto de la casa</p>
            <p className="secreto__texto">{r.secreto}</p>
            {r.deQuien && <p className="secreto__firma">{r.deQuien}</p>}
          </div>
        </div>
      )}
      <dl className="pie-receta">
        {r.acompana && (
          <div>
            <dt className="impreso">Se acompaña con</dt>
            <dd className="mano">{r.acompana}</dd>
          </div>
        )}
        <div>
          <dt className="impreso">La compartió</dt>
          <dd className="mano">
            <b>{r.autor}</b>
            {r.relacion ? `, ${r.relacion}` : ''}
          </dd>
        </div>
      </dl>
    </div>
  );
}

type Props = {
  r: Receta;
  indice: number;
  folio: number;
  side: 'left' | 'right';
  secciones: Seccion[];
};

/** Una página de receta con las secciones que le tocan. */
export function RecetaPagina({ r, indice, folio, side, secciones }: Props) {
  const tieneEncabezado = secciones.includes('encabezado');
  return (
    <Paper side={side} folio={folio} className={`receta receta--${secciones.join('-')}`}>
      {secciones.map((s) => {
        // la ficha de porciones y tiempo va con el encabezado si comparten página;
        // en el recetario de bolsillo pasa a la página de ingredientes
        if (s === 'encabezado')
          return <Encabezado key={s} r={r} numero={indice + 1} conFicha={secciones.includes('ingredientes')} />;
        if (s === 'ingredientes')
          return <Ingredientes key={s} r={r} primero={!tieneEncabezado} conFicha={!tieneEncabezado} />;
        if (s === 'pasos') return <Pasos key={s} r={r} />;
        return <Secreto key={s} r={r} />;
      })}
    </Paper>
  );
}
