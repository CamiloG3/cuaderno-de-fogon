# Cuaderno de fogón

Recetario de cocina colombiana con forma de libro de tapa dura: tapa de tela estampada con ingredientes, lomo forrado en mantel de cuadros, cinta marcapáginas y páginas impresas que cada familia llena a mano. Las recetas las comparten las personas que las cocinan, y cada receta ocupa una doble página: a la izquierda de dónde viene, quién la enseñó y los ingredientes; a la derecha los pasos y el secreto de la casa.

## Cómo correrlo

```bash
npm install
npm run dev
```

## Cómo está hecho

- **React + Vite + TypeScript.**
- **Motion** para las animaciones con física (resortes al soltar la hoja).
- **CSS 3D** para el libro: el texto sigue siendo texto real, nítido y accesible.
- **Letras:** Caprasimo para los titulares, Literata para lo impreso, Kalam y Nanum Pen Script para lo escrito a mano.

| Archivo | Qué hace |
|---|---|
| `src/data/recetas.ts` | Las recetas, con los mismos campos que pedirá el formulario |
| `src/data/hojas.tsx` | Arma las hojas: frente y reverso de cada una |
| `src/notebook/Notebook.tsx` | Estado del cuaderno, cámara, arrastre y teclado |
| `src/notebook/Leaf.tsx` | La hoja que gira: se parte en franjas para arquearse desde el lomo |
| `src/notebook/Stack.tsx` | Las pilas de hojas con su grosor |
| `src/pages/Ilustraciones.tsx` | Dibujos de ingredientes a dos tintas: tapa, guardas y adornos |
| `src/pages/` | Tapa, índice, páginas de receta e invitación |

En los pasos de una receta, `[[media hora|40 minutos]]` se dibuja como un tachón con la corrección en rojo.

## Fotos

Las fotos de ejemplo vienen de Wikimedia Commons con licencia libre; el crédito aparece debajo de cada foto.
