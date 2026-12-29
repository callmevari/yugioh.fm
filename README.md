# ForbiddenMemories.net — fusiones de Forbidden Memories

Calculadora de fusiones no oficial para **Yu-Gi-Oh! Forbidden Memories (PS1)**.

- **Tablero** (`/`): zonas HAND y FIELD con duplicados, drag & drop, fusiones en tiempo real (Hand, Field + Hand, cadenas), orden por ATK/DEF, filtro por origen, buscador de carta objetivo. El estado se guarda en `localStorage`.
- **Cartas** (`/cards`): las 722 cartas, búsqueda, filtros y orden por ATK / DEF / nombre / número. Detalle con recetas, fusiones y equips.
- **Laboratorio** (`/lab`): dos cartas → resultado, más todas las fusiones de una carta.
- **Mecánicas** (`/mechanics`): ciclos de estrellas guardianas, tabla tipo × terreno y catálogo de equips, magias, trampas y rituales con sus efectos.

En el tablero además: **ENEMY FIELD** opcional, simulador de **terreno** con veredicto (a quién favorece), panel **Apoyo** (qué hace cada equip, magia, trampa o ritual de la mano sobre el tablero) y panel **Batalla** (ATK/DEF en el terreno activo y grilla de estrellas contra cada monstruo rival).

## Datos y reglas

| Archivo | Contenido | Fuente |
| --- | --- | --- |
| `src/data/cards.json` | 722 cartas: nombre, tipo, atributo, nivel, ATK, DEF, estrellas guardianas, password, costo | bundle público de <https://yugioh-fm-db.pages.dev> |
| `src/data/fusions.json` | 25.131 fusiones como triples planos `[material, material, resultado]` | tabla del disco, decodificada en [Forbidden-Memories-Recompiled](https://github.com/krystalgamer/Yu-Gi-Oh-Forbidden-Memories-Recompiled) (`notes/research/fusion-and-drop-tables`) |
| `src/data/equips.json` | 34 equips → 4.041 pares (equip, monstruo) aceptados | misma tabla del disco |
| `src/data/rituals.json` | 24 rituales: tres sacrificios y resultado | bundle del sitio de referencia, contrastado con los ejemplos del repositorio |
| `src/lib/rules.ts` | ciclos de estrellas (±500), tabla de terrenos (±500 por tipo), bonus de equips (+500, Megamorph +1000), efectos de magias y umbrales de trampas | código y tablas del ejecutable documentados en ese repositorio (`notes/research/the-game.md` §3 y §5.4–5.8) |

La tabla de fusiones del sitio de referencia difiere de la del disco (le faltan 25 pares y tiene 15 que no existen en el juego), y a su tabla de equips le faltan 4 pares; por eso fusiones y equips salen de la tabla del disco.

Nada se infiere: si un par no está en la tabla, no fusiona ni equipa. La app no incluye ilustraciones ni textos de las cartas; cada carta usa un emblema generado a partir de su número, nivel y atributo, y los efectos están redactados de nuevo.

## Reglas modeladas

- Las fusiones se resuelven en orden: el resultado de cada paso se fusiona con la siguiente carta (máx. 5 cartas de la mano).
- Field + Hand: el monstruo del campo es el primer material; el resto sale de la mano.
- Field + Field no existe en el juego: dos monstruos que ya están en el campo nunca se combinan entre sí.
- Límites originales (5 en mano, 5 monstruos en campo) activos por defecto; se pueden desactivar.
- Estrellas guardianas: dos ciclos cerrados (6 y 4); +500 contra la siguiente del ciclo, −500 contra la anterior, 0 en cualquier otro caso.
- Terreno: uno solo para ambos jugadores; ±500 de ATK y DEF según el tipo del monstruo, con tope 0–9999.
- Equips: solo sobre los monstruos de su tabla; +500 (+1000 Megamorph).
- Rituales: los tres sacrificios deben estar en tu campo.

## Publicación

Sitio 100 % estático (sin backend): S3 privado + CloudFront. URL: https://forbiddenmemories.net (CloudFront: https://d1gt7gohelpt5z.cloudfront.net)

- `npm run export` genera `out/`; `npm run deploy` lo construye, lo sube y limpia la caché (necesita `aws login`).
- Cada carta tiene página propia (`/cards/<nombre>/`, 722 en total) con sus datos, estrellas, terrenos y fusiones; `npm run export` regenera `sitemap.xml` con todas.
- SEO: título, descripción, enlace canónico y vista previa para redes por página (`src/lib/site.ts`), `public/robots.txt`, `public/sitemap.xml`, `public/og.png`.
- Al cambiar de dominio: `NEXT_PUBLIC_SITE_URL` (o el valor por defecto en `src/lib/site.ts`), `robots.txt` y `sitemap.xml`.

## Teclado

Toda la app se puede usar sin mouse. `?` abre la lista completa de atajos (también el botón del teclado en la barra superior).

- Flechas: moverse entre cartas y fusiones. `Enter` juega la carta de HAND o la fusión enfocada.
- `1`–`9`: jugar la fusión con ese número. `U` deshace.
- `Shift` + `H` / `F` / `M` / `E`: agregar carta a HAND, FIELD, MAGIC & TRAP, ENEMY. `Shift` + `X`: carta enemiga boca abajo.
- Sobre una carta: `M` mover, `S` estrella, `D` duplicar, `T` usar terreno, `V` revelar, `Supr` quitar, `I` ficha.
- `P` cambia de panel, `R` de terreno, `L` de idioma, `Alt` + `1`–`4` de página, `/` busca.

Lógica en `src/components/Keyboard.tsx`; los textos de la ayuda en `src/i18n/locales/*/keys.json`.

## Idiomas

Español, inglés y portugués. Selector ES / EN / PT arriba a la derecha; la elección se guarda en el navegador (`meld-locale`) y en la primera visita se usa el idioma del navegador si es uno de los tres.

- Textos en `src/i18n/locales/<es|en|pt>/<sección>.json`, un archivo por sección de la app.
- En el código: `tr("seccion.clave", { variable })` desde `@/i18n` (en componentes de servidor, `<T k="..." />`).
- Para agregar un texto: misma clave en los tres idiomas. `npm run verify` falla si a un idioma le falta una clave o si el código usa una clave que no existe.
- No se traducen los datos del juego: nombres de cartas, tipos, atributos, estrellas guardianas, terrenos ni las zonas HAND / FIELD.

## Desarrollo

```bash
npm run dev      # http://localhost:3000
npm run build
npm run verify   # chequeo de datos y motor de fusiones
```

Stack: Next.js (App Router) · React · TypeScript · Tailwind CSS v4 · Zustand.
