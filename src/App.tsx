import { useEffect, useMemo, useState } from 'react';
import { armarHojas } from './data/hojas';
import { pedirPublicadas, publicadasGuardadas } from './data/publicadas';
import { recetas as ejemplos, type Receta } from './data/recetas';
import { ConFormulario, useEscribir } from './form/Formulario';
import { Notebook, useLayout } from './notebook/Notebook';

export function App() {
  const layout = useLayout();
  const modo = layout.mobile ? 'libreta' : 'cuaderno';

  // las recetas de ejemplo, y después las que llegaron por el formulario y ya
  // están publicadas en la hoja (primero las que quedaron guardadas, luego las frescas)
  const [publicadas, setPublicadas] = useState<Receta[]>(publicadasGuardadas);
  useEffect(() => {
    pedirPublicadas().then((nuevas) => {
      if (!nuevas) return;
      setPublicadas((antes) => (JSON.stringify(antes) === JSON.stringify(nuevas) ? antes : nuevas));
    });
  }, []);
  const recetas = useMemo(() => [...ejemplos, ...publicadas], [publicadas]);
  const hojas = useMemo(() => armarHojas(recetas, modo), [recetas, modo]);

  // las fotos se cargan y decodifican de una vez, para que no aparezcan
  // en blanco por un instante cuando una hoja las muestra por primera vez
  useEffect(() => {
    recetas.forEach((r) => {
      if (!r.foto) return;
      const img = new Image();
      img.src = r.foto.src;
      img.decode?.().catch(() => {});
    });
  }, [recetas]);
  return (
    <ConFormulario libreta={layout.mobile} numero={recetas.length + 1}>
      <main className="mesa">
        <header className="cabecera">
          <h1>Cocina cuidadana</h1>
          <p>Recetario de las casas de Colombia, escrito por quienes cocinan.</p>
          <BotonEscribir />
        </header>
        <Notebook key={modo} sheets={hojas} layout={layout} />
      </main>
    </ConFormulario>
  );
}

function BotonEscribir() {
  const abrir = useEscribir();
  return (
    <button type="button" className="cabecera__escribir" onClick={abrir}>
      <span className="cabecera__escribir-largo">Escribir mi receta</span>
      <span className="cabecera__escribir-corto" aria-hidden="true">
        Mi receta
      </span>
    </button>
  );
}
