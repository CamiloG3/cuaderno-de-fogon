import { useMemo } from 'react';
import { armarHojas } from './data/hojas';
import { recetas } from './data/recetas';
import { Notebook } from './notebook/Notebook';

export function App() {
  const hojas = useMemo(() => armarHojas(recetas), []);
  return (
    <main className="mesa">
      <header className="cabecera">
        <h1>Cuaderno de fogón</h1>
        <p>Recetas de las casas de Colombia, escritas por quienes las cocinan.</p>
      </header>
      <Notebook sheets={hojas} />
    </main>
  );
}
