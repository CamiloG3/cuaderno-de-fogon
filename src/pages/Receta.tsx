import { colorPorDefecto, coloresRegion, type Receta } from '../data/recetas';
import { Escrito, Paper } from './Paper';

const alturaPestana = (indice: number) => 3 + (indice % 5) * 6.5;

function pestana(r: Receta, indice: number) {
  const c = coloresRegion[r.departamento] ?? colorPorDefecto;
  return { label: r.departamento, fondo: c.fondo, texto: c.texto, top: alturaPestana(indice) };
}

/** Página izquierda: de dónde viene, quién la enseñó, foto e ingredientes. */
export function RecetaIzq({ r, indice, folio }: { r: Receta; indice: number; folio: number }) {
  return (
    <Paper side="left" folio={folio} fecha={r.fecha} tab={pestana(r, indice)} className="receta">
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
            <img src={r.foto.src} alt={r.foto.alt} draggable={false} />
            <figcaption className="credito">
              <a href={r.foto.url} target="_blank" rel="noopener noreferrer">
                {r.foto.credito}
              </a>
            </figcaption>
          </figure>
        )}
      </div>
      <p className="subt">
        <u>Lo que se necesita</u> <span className="lapiz">({r.porciones})</span>
      </p>
      <ul className="ingr">
        {r.ingredientes.map((i, k) => (
          <li key={k}>
            {i.cantidad && <span className="cant">{i.cantidad}</span>} {i.item}
          </li>
        ))}
      </ul>
    </Paper>
  );
}

/** Página derecha: los pasos, el secreto y quién la compartió. */
export function RecetaDer({ r, indice, folio }: { r: Receta; indice: number; folio: number }) {
  return (
    <Paper side="right" folio={folio} tab={pestana(r, indice)} className="receta">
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
    </Paper>
  );
}
