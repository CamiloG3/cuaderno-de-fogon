import { useEffect, useMemo } from 'react';
import { armarHojas } from './data/hojas';
import { recetas } from './data/recetas';
import { Notebook, useLayout } from './notebook/Notebook';

export function App() {
  const layout = useLayout();
  const modo = layout.mobile ? 'libreta' : 'cuaderno';
  const hojas = useMemo(() => armarHojas(recetas, modo), [modo]);

  // las fotos se cargan y decodifican de una vez, para que no aparezcan
  // en blanco por un instante cuando una hoja las muestra por primera vez
  useEffect(() => {
    recetas.forEach((r) => {
      if (!r.foto) return;
      const img = new Image();
      img.src = r.foto.src;
      img.decode?.().catch(() => {});
    });
  }, []);
  return (
    <main className="mesa">
      <header className="cabecera">
        <h1>Cuaderno de fogón</h1>
        <p>Recetas de las casas de Colombia, escritas por quienes las cocinan.</p>
      </header>
      <Notebook key={modo} sheets={hojas} layout={layout} />
    </main>
  );
}
