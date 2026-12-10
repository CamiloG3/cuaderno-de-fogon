import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type ReactNode,
} from 'react';
import {
  aReceta,
  borradorVacio,
  borrarBorrador,
  cargarBorrador,
  guardarBorrador,
  revisar,
  tieneAlgo,
  type Borrador,
  type Faltas,
} from './borrador';
import { departamentos } from './departamentos';
import { enviarReceta, reducirFoto, type Resultado } from './enviar';
import { VistaPrevia } from './VistaPrevia';

/* ------------------------------------------------------------------ */
/* quién abre el formulario                                            */
/* ------------------------------------------------------------------ */

const EscribirContext = createContext<() => void>(() => {});
export const useEscribir = () => useContext(EscribirContext);

/**
 * Envuelve la mesa. El formulario se dibuja al lado del libro y no adentro,
 * para que tocarlo no arrastre ni pase hojas.
 */
export function ConFormulario({ children, libreta, numero }: { children: ReactNode; libreta: boolean; numero: number }) {
  const [abierto, setAbierto] = useState(false);
  const volverA = useRef<HTMLElement | null>(null);
  const abrir = () => {
    volverA.current = document.activeElement as HTMLElement | null;
    setAbierto(true);
  };
  const cerrar = () => {
    setAbierto(false);
    volverA.current?.focus?.();
  };
  return (
    <EscribirContext.Provider value={abrir}>
      {children}
      {abierto && <Formulario onCerrar={cerrar} libreta={libreta} numero={numero} />}
    </EscribirContext.Provider>
  );
}

/* ------------------------------------------------------------------ */
/* piezas                                                              */
/* ------------------------------------------------------------------ */

const PASOS = ['El plato', 'Lo que se necesita', 'Cómo se hace', 'La historia y el secreto', 'Quién la comparte', 'Así queda'];
const ULTIMO = PASOS.length - 1;

function Falta({ id, texto }: { id: string; texto?: string }) {
  return (
    <p className="ficha__falta" id={`${id}-falta`} role={texto ? 'alert' : undefined}>
      {texto}
    </p>
  );
}

type CampoProps = {
  id: string;
  etiqueta: string;
  ayuda?: string;
  falta?: string;
  valor: string;
  onCambio: (v: string) => void;
  ejemplo?: string;
  largo?: boolean;
  obligatorio?: boolean;
  tipo?: string;
  autoComplete?: string;
  ancho?: 'corto' | 'medio';
};

function Campo({ id, etiqueta, ayuda, falta, valor, onCambio, ejemplo, largo, obligatorio, tipo, autoComplete, ancho }: CampoProps) {
  const describe = [ayuda && `${id}-ayuda`, falta && `${id}-falta`].filter(Boolean).join(' ') || undefined;
  const comun = {
    id,
    value: valor,
    placeholder: ejemplo,
    'aria-invalid': falta ? true : undefined,
    'aria-describedby': describe,
    'aria-required': obligatorio || undefined,
  };
  return (
    <div className={`campo${ancho ? ` campo--${ancho}` : ''}${falta ? ' campo--falta' : ''}`}>
      <label className="campo__etiqueta" htmlFor={id}>
        {etiqueta}
        {!obligatorio && <span className="campo__opcional"> · si quieres</span>}
      </label>
      {ayuda && (
        <p className="campo__ayuda" id={`${id}-ayuda`}>
          {ayuda}
        </p>
      )}
      {largo ? (
        <textarea className="campo__texto campo__texto--largo" rows={3} {...comun} onChange={(e) => onCambio(e.target.value)} />
      ) : (
        <input
          className="campo__texto"
          type={tipo ?? 'text'}
          autoComplete={autoComplete ?? 'off'}
          {...comun}
          onChange={(e) => onCambio(e.target.value)}
        />
      )}
      <Falta id={id} texto={falta} />
    </div>
  );
}

/** Casilla impresa de verdad: un checkbox o radio que se marca a mano. */
function CasillaInput({
  tipo,
  nombre,
  checked,
  onChange,
  children,
  id,
  invalida,
}: {
  tipo: 'radio' | 'checkbox';
  nombre: string;
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
  id?: string;
  invalida?: boolean;
}) {
  return (
    <label className="casilla casilla--input">
      <input
        type={tipo}
        name={nombre}
        id={id}
        checked={checked}
        onChange={onChange}
        aria-invalid={invalida || undefined}
        aria-describedby={invalida && id ? `${id}-falta` : undefined}
      />
      <span className="casilla__caja" aria-hidden="true">
        <svg viewBox="0 0 20 20">
          <path d="M3 11c3 2 4 4 5 6 3-7 7-12 11-15" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </span>
      <span className="casilla__label">{children}</span>
    </label>
  );
}

/** "2 tazas de arroz" → { cantidad: "2 tazas", item: "de arroz" }, como en el libro. */
function partirIngrediente(linea: string) {
  const t = linea.replace(/^[\s•\-*·]+/, '').trim();
  const m = t.match(
    /^((?:\d+[\d.,/]*|½|¼|¾|media|medio|un|una|dos|tres|cuatro|cinco|seis)\s*(?:kilos?|kg|gramos?|gr?|libras?|lb|litros?|l|tazas?|pocillos?|cucharadas?|cucharaditas?|tallos?|dientes?|ramas?|ramitas?|hojas?|pizcas?|cabezas?|unidades?|atados?|manojos?|puñados?|chorritos?|chorros?|pedazos?|trozos?|latas?|paquetes?|bolsas?|vasos?|copas?|pocos?|poquitos?)?)\s+(.+)$/i,
  );
  if (!m) return { cantidad: '', item: t };
  return { cantidad: m[1].trim(), item: m[2].trim() };
}

/* ------------------------------------------------------------------ */
/* el formulario                                                       */
/* ------------------------------------------------------------------ */

function Formulario({ onCerrar, libreta, numero }: { onCerrar: () => void; libreta: boolean; numero: number }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const cuerpo = useRef<HTMLDivElement>(null);
  const tituloPaso = useRef<HTMLHeadingElement>(null);
  /** a dónde mover el cursor apenas se dibuje lo que acaba de cambiar */
  const enfocar = useRef<(() => void) | null>(null);
  useEffect(() => {
    const f = enfocar.current;
    enfocar.current = null;
    f?.();
  });

  const guardado = useMemo(cargarBorrador, []);
  const [b, setB] = useState<Borrador>(() => guardado ?? borradorVacio());
  const [retomada] = useState(() => Boolean(guardado && tieneAlgo(guardado)));
  const [paso, setPaso] = useState(0);
  const [visto, setVisto] = useState(0);
  const [faltas, setFaltas] = useState<Faltas>({});
  const [trampa, setTrampa] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [avisoFoto, setAvisoFoto] = useState('');

  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
  }, []);

  // se guarda todo lo que se escribe, para no perder nada si se cierra
  useEffect(() => {
    if (resultado?.estado === 'enviada') return;
    const ok = guardarBorrador(b);
    if (!ok && b.foto) setAvisoFoto('La foto es muy grande para guardarla en el navegador: si cierras, tendrás que volver a ponerla.');
  }, [b, resultado]);

  const pon = <K extends keyof Borrador>(k: K, v: Borrador[K]) => {
    setB((prev) => ({ ...prev, [k]: v }));
    if (faltas[k]) setFaltas((f) => ({ ...f, [k]: undefined }));
  };

  const irA = (n: number) => {
    setPaso(n);
    setVisto((v) => Math.max(v, n));
    setFaltas({});
    cuerpo.current?.scrollTo({ top: 0 });
    enfocar.current = () => tituloPaso.current?.focus();
  };

  const seguir = () => {
    const f = revisar(b, paso);
    const claves = Object.keys(f) as (keyof Borrador)[];
    if (claves.length) {
      setFaltas(f);
      enfocar.current = () =>
        cuerpo.current?.querySelector<HTMLElement>('[aria-invalid="true"], .ficha__lista--falta input, .ficha__lista--falta textarea')?.focus();
      return;
    }
    irA(paso + 1);
  };

  const empezarOtra = () => {
    borrarBorrador();
    setB(borradorVacio());
    setVisto(0);
    irA(0);
  };

  const enviar = async () => {
    setEnviando(true);
    const r = await enviarReceta(b, trampa);
    setEnviando(false);
    setResultado(r);
    if (r.estado === 'enviada') borrarBorrador();
  };

  /* ---- listas ---- */
  const ingr = b.ingredientes;
  const ponIngr = (k: number, campo: 'cantidad' | 'item', v: string) =>
    pon(
      'ingredientes',
      ingr.map((i, j) => (j === k ? { ...i, [campo]: v } : i)),
    );
  const pegarIngr = (k: number, e: ClipboardEvent<HTMLInputElement>) => {
    const texto = e.clipboardData.getData('text');
    const lineas = texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lineas.length < 2) return;
    e.preventDefault();
    const nuevos = lineas.map(partirIngrediente);
    const antes = ingr.slice(0, k);
    const despues = ingr.slice(k + 1).filter((i) => i.item || i.cantidad);
    pon('ingredientes', [...antes, ...nuevos, ...despues, { cantidad: '', item: '' }]);
  };
  const pegarPasos = (k: number, e: ClipboardEvent<HTMLTextAreaElement>) => {
    const lineas = e.clipboardData
      .getData('text')
      .split(/\r?\n/)
      .map((l) => l.replace(/^\s*(\d+[.)-]|[•\-*·])\s*/, '').trim())
      .filter(Boolean);
    if (lineas.length < 2) return;
    e.preventDefault();
    const despues = b.pasos.slice(k + 1).filter((p) => p.trim());
    pon('pasos', [...b.pasos.slice(0, k), ...lineas, ...despues]);
  };

  const ponerFoto = async (archivo?: File) => {
    if (!archivo) return;
    setAvisoFoto('');
    try {
      pon('foto', await reducirFoto(archivo));
    } catch {
      setAvisoFoto('No pudimos abrir esa foto. Prueba con otra en JPG o PNG.');
    }
  };

  const receta = useMemo(() => aReceta(b), [b]);

  /* ---- cada paso ---- */
  const contenido = () => {
    switch (paso) {
      case 0:
        return (
          <>
            <Campo id="nombre" etiqueta="¿Cómo se llama el plato?" ejemplo="Ej.: Sancocho de gallina" valor={b.nombre} onCambio={(v) => pon('nombre', v)} falta={faltas.nombre} obligatorio />
            <Campo
              id="apodo"
              etiqueta="¿Cómo le dicen en tu casa?"
              ejemplo="Ej.: en la casa le decimos “el sancocho del paseo”"
              valor={b.apodo}
              onCambio={(v) => pon('apodo', v)}
            />
            <div className="ficha__fila">
              <Campo id="municipio" etiqueta="¿Dónde se cocina?" ayuda="El pueblo, la vereda o la ciudad." ejemplo="Ej.: Tuluá" valor={b.municipio} onCambio={(v) => pon('municipio', v)} falta={faltas.municipio} obligatorio />
              <div className={`campo${faltas.departamento ? ' campo--falta' : ''}`}>
                <label className="campo__etiqueta" htmlFor="departamento">
                  Departamento
                </label>
                <p className="campo__ayuda campo__ayuda--vacia" aria-hidden="true">
                  &nbsp;
                </p>
                <select
                  id="departamento"
                  className="campo__texto campo__select"
                  value={b.departamento}
                  onChange={(e) => pon('departamento', e.target.value)}
                  aria-required
                  aria-invalid={faltas.departamento ? true : undefined}
                  aria-describedby={faltas.departamento ? 'departamento-falta' : undefined}
                >
                  <option value="">Escoger…</option>
                  {departamentos.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
                <Falta id="departamento" texto={faltas.departamento} />
              </div>
            </div>
            <div className="ficha__fila">
              <Campo id="porciones" etiqueta="¿Para cuántos alcanza?" ejemplo="Ej.: para 8" valor={b.porciones} onCambio={(v) => pon('porciones', v)} falta={faltas.porciones} obligatorio ancho="medio" />
              <Campo id="tiempo" etiqueta="¿Cuánto se demora?" ejemplo="Ej.: hora y media, más o menos" valor={b.tiempo} onCambio={(v) => pon('tiempo', v)} />
            </div>
            <fieldset className="campo campo--casillas">
              <legend className="campo__etiqueta">
                ¿Cuándo se hace en tu casa?<span className="campo__opcional"> · si quieres</span>
              </legend>
              <div className="casillas">
                {(
                  [
                    ['diario', 'a diario'],
                    ['domingo', 'el domingo'],
                    ['fiesta', 'de fiesta'],
                  ] as const
                ).map(([valor, texto]) => (
                  <CasillaInput key={valor} tipo="radio" nombre="ocasion" checked={b.ocasion === valor} onChange={() => pon('ocasion', b.ocasion === valor ? '' : valor)}>
                    {texto}
                  </CasillaInput>
                ))}
              </div>
            </fieldset>
          </>
        );

      case 1:
        return (
          <>
            <p className="ficha__intro">
              Como lo dirías en la cocina: “un manojo de cilantro”, “la sal que pida”. Si ya la tienes escrita en otro lado, pega la lista completa en el primer renglón y la repartimos.
            </p>
            <div className="ficha__cabeza-lista" aria-hidden="true">
              <span className="impreso">Cuánto</span>
              <span className="impreso">Qué</span>
            </div>
            <ul className={`ficha__lista${faltas.ingredientes ? ' ficha__lista--falta' : ''}`}>
              {ingr.map((i, k) => (
                <li key={k} className="ingr-fila">
                  <input
                    className="campo__texto ingr-fila__cant"
                    value={i.cantidad}
                    onChange={(e) => ponIngr(k, 'cantidad', e.target.value)}
                    placeholder={k === 0 ? '1 kilo' : ''}
                    aria-label={`Cantidad del ingrediente ${k + 1}`}
                  />
                  <input
                    className="campo__texto"
                    value={i.item}
                    onChange={(e) => ponIngr(k, 'item', e.target.value)}
                    onPaste={(e) => pegarIngr(k, e)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const siguiente = () =>
                          cuerpo.current?.querySelectorAll<HTMLInputElement>('.ingr-fila__cant')[k + 1]?.focus();
                        // si el renglón ya existe se salta enseguida; si no, apenas se dibuje
                        if (k < ingr.length - 1) siguiente();
                        else {
                          enfocar.current = siguiente;
                          pon('ingredientes', [...ingr, { cantidad: '', item: '' }]);
                        }
                      }
                    }}
                    placeholder={k === 0 ? 'de yuca' : ''}
                    aria-label={`Ingrediente ${k + 1}`}
                    aria-describedby={faltas.ingredientes ? 'ingredientes-falta' : undefined}
                  />
                  <button
                    type="button"
                    className="quitar"
                    onClick={() => pon('ingredientes', ingr.length > 1 ? ingr.filter((_, j) => j !== k) : [{ cantidad: '', item: '' }])}
                    aria-label={`Quitar ingrediente ${k + 1}`}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
            <Falta id="ingredientes" texto={faltas.ingredientes} />
            <button
              type="button"
              className="mas"
              onClick={() => {
                enfocar.current = () => [...(cuerpo.current?.querySelectorAll<HTMLInputElement>('.ingr-fila__cant') ?? [])].at(-1)?.focus();
                pon('ingredientes', [...ingr, { cantidad: '', item: '' }]);
              }}
            >
              + otro ingrediente
            </button>
          </>
        );

      case 2:
        return (
          <>
            <p className="ficha__intro">
              Un paso por renglón, en el orden en que se hacen. Lo que la abuela diría de memoria también cuenta: “hasta que la yuca se abra”.
            </p>
            <ol className={`ficha__lista ficha__pasos-lista${faltas.pasos ? ' ficha__lista--falta' : ''}`}>
              {b.pasos.map((p, k) => (
                <li key={k} className="paso-fila">
                  <span className="pasos__n" aria-hidden="true">
                    {k + 1}
                  </span>
                  <textarea
                    className="campo__texto campo__texto--largo"
                    rows={2}
                    value={p}
                    onChange={(e) => pon('pasos', b.pasos.map((x, j) => (j === k ? e.target.value : x)))}
                    onPaste={(e) => pegarPasos(k, e)}
                    placeholder={k === 0 ? 'Ej.: Poner la gallina en la olla con el agua fría…' : ''}
                    aria-label={`Paso ${k + 1}`}
                    aria-describedby={faltas.pasos ? 'pasos-falta' : undefined}
                  />
                  <button
                    type="button"
                    className="quitar"
                    onClick={() => pon('pasos', b.pasos.length > 1 ? b.pasos.filter((_, j) => j !== k) : [''])}
                    aria-label={`Quitar paso ${k + 1}`}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ol>
            <Falta id="pasos" texto={faltas.pasos} />
            <button
              type="button"
              className="mas"
              onClick={() => {
                enfocar.current = () => [...(cuerpo.current?.querySelectorAll<HTMLTextAreaElement>('.paso-fila textarea') ?? [])].at(-1)?.focus();
                pon('pasos', [...b.pasos, '']);
              }}
            >
              + otro paso
            </button>
          </>
        );

      case 3:
        return (
          <>
            <Campo
              id="historia"
              etiqueta="¿Quién te la enseñó?"
              ayuda="Cuéntanos de esa persona y de cuándo se hace."
              ejemplo="Ej.: Me la enseñó mi abuela Rosalba. Se hace los domingos de paseo de olla al río, en fogón de leña."
              valor={b.historia}
              onCambio={(v) => pon('historia', v)}
              largo
            />
            <div className="ficha__secreto">
              <Campo
                id="secreto"
                etiqueta="El secreto de la casa"
                ayuda="Eso que no está en ningún libro y que hace que sepa a tu casa."
                ejemplo="Ej.: El plátano se parte con la uña, nunca con cuchillo."
                valor={b.secreto}
                onCambio={(v) => pon('secreto', v)}
                largo
              />
              <Campo id="deQuien" etiqueta="¿De quién es ese secreto?" ejemplo="Ej.: el secreto de la abuela" valor={b.deQuien} onCambio={(v) => pon('deQuien', v)} />
            </div>
            <Campo id="acompana" etiqueta="¿Con qué se acompaña?" ejemplo="Ej.: arroz blanco, aguacate y ají" valor={b.acompana} onCambio={(v) => pon('acompana', v)} />

            <div className="campo campo--foto">
              <p className="campo__etiqueta" id="foto-etiqueta">
                Una foto del plato
              </p>
              <p className="campo__ayuda" id="foto-ayuda">
                Puede ser con el celular y no tiene que ser perfecta: como se ve en la mesa de tu casa.
              </p>
              {b.foto ? (
                <div className="foto-subida">
                  <figure className="foto">
                    <img src={b.foto} alt={`Tu foto de ${b.nombre || 'la receta'}`} />
                    <span className="esquinero esquinero--a" aria-hidden="true" />
                    <span className="esquinero esquinero--b" aria-hidden="true" />
                    <span className="esquinero esquinero--c" aria-hidden="true" />
                    <span className="esquinero esquinero--d" aria-hidden="true" />
                  </figure>
                  <div className="foto-subida__lado">
                    <CasillaInput tipo="checkbox" nombre="fotoPropia" id="fotoPropia" checked={b.fotoPropia} onChange={() => pon('fotoPropia', !b.fotoPropia)} invalida={Boolean(faltas.fotoPropia)}>
                      La tomé yo, o quien la tomó me dio permiso de publicarla.
                    </CasillaInput>
                    <Falta id="fotoPropia" texto={faltas.fotoPropia} />
                    <button type="button" className="mas" onClick={() => { pon('foto', ''); pon('fotoPropia', false); }}>
                      Quitar la foto
                    </button>
                  </div>
                </div>
              ) : (
                <label className="foto-vacia">
                  <input
                    type="file"
                    accept="image/*"
                    className="visually-hidden"
                    aria-labelledby="foto-etiqueta"
                    aria-describedby={faltas.foto ? 'foto-ayuda foto-falta' : 'foto-ayuda'}
                    aria-required
                    aria-invalid={faltas.foto ? true : undefined}
                    onChange={(e) => ponerFoto(e.target.files?.[0])}
                  />
                  <span className="foto-vacia__marco" aria-hidden="true">
                    <span className="esquinero esquinero--a" />
                    <span className="esquinero esquinero--b" />
                    <span className="esquinero esquinero--c" />
                    <span className="esquinero esquinero--d" />
                  </span>
                  <span className="foto-vacia__texto">Escoger una foto</span>
                </label>
              )}
              {!b.foto && <Falta id="foto" texto={faltas.foto} />}
              {avisoFoto && <p className="ficha__falta" role="alert">{avisoFoto}</p>}
            </div>
          </>
        );

      case 4:
        return (
          <>
            <div className="ficha__fila">
              <Campo id="autor" etiqueta="¿Con qué nombre la firmamos?" ayuda="Así sale impreso. Puede ser solo el nombre y una inicial." ejemplo="Ej.: Laura M." valor={b.autor} onCambio={(v) => pon('autor', v)} falta={faltas.autor} obligatorio autoComplete="name" />
              <Campo id="relacion" etiqueta="¿Qué eres de esa persona?" ayuda="Va al lado de tu nombre." ejemplo="Ej.: nieta de Rosalba" valor={b.relacion} onCambio={(v) => pon('relacion', v)} />
            </div>
            <Campo
              id="contacto"
              etiqueta="Un correo o un celular"
              ayuda="Solo para avisarte cuando salga en el libro o preguntarte algo. No se imprime ni se comparte."
              ejemplo="Ej.: nombre@correo.com"
              valor={b.contacto}
              onCambio={(v) => pon('contacto', v)}
              autoComplete="email"
            />
            {/* los robots llenan todo; las personas no ven este campo */}
            <div className="trampa" aria-hidden="true">
              <label htmlFor="sitio">Sitio web</label>
              <input id="sitio" tabIndex={-1} autoComplete="off" value={trampa} onChange={(e) => setTrampa(e.target.value)} />
            </div>
            <div className={`ficha__permiso${faltas.permiso ? ' campo--falta' : ''}`}>
              <CasillaInput tipo="checkbox" nombre="permiso" id="permiso" checked={b.permiso} onChange={() => pon('permiso', !b.permiso)} invalida={Boolean(faltas.permiso)}>
                Doy permiso para que esta receta se publique en Cocina cuidadana con el nombre que escribí. Entiendo que la pueden corregir un poquito para que quepa en la página.
              </CasillaInput>
              <Falta id="permiso" texto={faltas.permiso} />
            </div>
          </>
        );

      default:
        return <VistaPrevia r={receta} numero={numero} libreta={libreta} />;
    }
  };

  /* ---- después de enviar ---- */
  if (resultado && resultado.estado !== 'error') {
    const llego = resultado.estado === 'enviada';
    return (
      <dialog ref={dialogo} className="ficha ficha--fin" aria-labelledby="ficha-fin" onClose={onCerrar}>
        <div className="ficha__fin">
          <p className="impreso">{llego ? 'Recibida' : 'Guardada en este navegador'}</p>
          <h2 id="ficha-fin" className="ficha__titulo">
            {llego ? '¡Llegó tu receta!' : 'Tu receta está lista'}
          </h2>
          {llego ? (
            <p className="ficha__intro">
              La vamos a leer con calma y, si todo está bien, la imprimimos en el libro.
              {b.contacto.trim() ? ' Te avisamos cuando salga.' : ''} Gracias por contarla.
            </p>
          ) : (
            <p className="ficha__intro">
              Todavía estamos terminando de abrir el buzón del recetario, así que no la pudimos recibir. No se pierde: quedó guardada en este navegador y la vas a encontrar tal cual cuando vuelvas a abrir el formulario.
            </p>
          )}
          <p className="ficha__firma">{llego ? '— Cocina cuidadana' : 'Vuelve pronto'}</p>
          <button type="button" className="btn-sello" onClick={onCerrar} autoFocus>
            Volver al libro
          </button>
        </div>
      </dialog>
    );
  }

  return (
    <dialog
      ref={dialogo}
      className={`ficha${paso === ULTIMO ? ' ficha--ancha' : ''}${libreta ? ' ficha--libreta' : ''}`}
      aria-labelledby="ficha-titulo"
      onClose={onCerrar}
    >
      <form
        className="ficha__hoja"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (paso < ULTIMO) seguir();
          else enviar();
        }}
      >
        <header className="ficha__cabecera">
          <div>
            <p className="impreso">Ficha para el recetario</p>
            <h2 id="ficha-titulo" className="ficha__titulo">
              Escribe tu receta
            </h2>
          </div>
          <button type="button" className="ficha__cerrar" onClick={() => dialogo.current?.close()}>
            Cerrar
            <span className="ficha__cerrar-nota">queda guardada</span>
          </button>
        </header>

        <nav className="ficha__pestanas" aria-label="Partes de la ficha">
          <ol>
            {PASOS.map((nombre, k) => (
              <li key={nombre}>
                <button
                  type="button"
                  title={nombre}
                  className={`pestana${k === paso ? ' pestana--actual' : ''}${k < visto || (k < paso) ? ' pestana--hecha' : ''}`}
                  aria-current={k === paso ? 'step' : undefined}
                  disabled={k > visto}
                  onClick={() => irA(k)}
                >
                  <span className="pestana__n">{k === ULTIMO ? '✻' : k + 1}</span>
                  <span className="pestana__nombre">{nombre}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="ficha__cuerpo" ref={cuerpo}>
          {retomada && paso === 0 && (
            <p className="ficha__retomada">
              Aquí está la receta que dejaste a medias.{' '}
              <button type="button" className="mas" onClick={empezarOtra}>
                Empezar otra
              </button>
            </p>
          )}
          <h3 className="ficha__paso" tabIndex={-1} ref={tituloPaso}>
            <span className="ficha__paso-n">{paso === ULTIMO ? 'Para terminar' : `${paso + 1} de ${ULTIMO}`}</span>
            {paso === ULTIMO ? 'Así quedaría en el libro' : PASOS[paso]}
          </h3>
          {contenido()}
        </div>

        <footer className="ficha__pie">
          {paso > 0 ? (
            <button type="button" className="ficha__atras" onClick={() => irA(paso - 1)}>
              ← {paso === ULTIMO ? 'Corregir' : 'Atrás'}
            </button>
          ) : (
            <span />
          )}
          {resultado?.estado === 'error' && (
            <p className="ficha__falta ficha__falta--envio" role="alert">
              No se pudo enviar. {resultado.detalle} Tu receta sigue guardada; intenta otra vez en un rato.
            </p>
          )}
          <button type="submit" className="btn-sello" disabled={enviando}>
            {paso < ULTIMO - 1 ? 'Seguir' : paso === ULTIMO - 1 ? 'Ver cómo queda' : enviando ? 'Enviando…' : 'Mandar al recetario'}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
