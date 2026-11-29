import { colorPorDefecto, coloresRegion, type Receta } from '../data/recetas';
import { Escrito, Paper } from './Paper';

/** Partes de una receta. En computador van de a dos por página; en la libreta, una por página. */
export type Seccion = 'encabezado' | 'ingredientes' | 'pasos' | 'secreto';

const alturaPestana = (indice: number) => 3 + (indice % 5) * 6.5;

function pestana(r: Receta, indice: number) {
  const c = coloresRegion[r.departamento] ?? colorPorDefecto;
  return { label: r.departamento, fondo: c.fondo, texto: c.texto, top: alturaPestana(indice) };
}

function Encabezado({ r }: { r: Receta }) {
  return (
    <>
      <div className="mancha" aria-hidden="true" />
      <h2 className="titulo">
        <span>{r.nombre}</span>
      </h2>
      {r.apodo && <p className="apodo">{r.apodo}</p>}
      <div className="cabeza">
        <div>
          <p className="lugar">
            {r.municipio}, {r.departamento}
          </p>
          {r.historia && <p className="lapiz">{r.historia}</p>}
        </div>
        {r.foto && (
          <figure className="foto">
            <span className="cinta" aria-hidden="true" />
            <img src={r.foto.src} alt={r.foto.alt} draggable={false} decoding="sync" />
            <figcaption className="credito">
              <a href={r.foto.url} target="_blank" rel="noopener noreferrer">
                {r.foto.credito}
              </a>
            </figcaption>
          </figure>
        )}
      </div>
    </>
  );
}

function Ingredientes({ r, primero }: { r: Receta; primero: boolean }) {
  return (
    <>
      <p className={`subt${primero ? ' subt--primero' : ''}`}>
        <u>Lo que se necesita</u> <span className="lapiz">({r.porciones})</span>
      </p>
      <ul className="ingr">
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
      <p className="subt subt--primero">
        <u>Cómo se hace</u>
      </p>
      <ol className="pasos">
        {r.pasos.map((p, k) => (
          <li key={k}>
            <Escrito texto={p} />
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
          <span className="cinta" aria-hidden="true" />
          <div className="secreto">
            <p>{r.secreto}</p>
            {r.deQuien && <small>{r.deQuien}</small>}
          </div>
        </div>
      )}
      {r.acompana && <p className="lapiz">Se acompaña con {r.acompana}.</p>}
      {r.tiempo && <p className="lapiz">Tiempo: {r.tiempo}.</p>}
      <p className="firma">
        La compartió <b>{r.autor}</b>
        {r.relacion ? `, ${r.relacion}` : ''}
      </p>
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
    <Paper
      side={side}
      folio={folio}
      fecha={tieneEncabezado ? r.fecha : undefined}
      tab={pestana(r, indice)}
      className={`receta receta--${secciones.join('-')}`}
    >
      {secciones.map((s) => {
        if (s === 'encabezado') return <Encabezado key={s} r={r} />;
        if (s === 'ingredientes') return <Ingredientes key={s} r={r} primero={!tieneEncabezado} />;
        if (s === 'pasos') return <Pasos key={s} r={r} />;
        return <Secreto key={s} r={r} />;
      })}
    </Paper>
  );
}
