This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

Para destacar las fechas con asistencia en el calendario, ejecuta
[`db/attendance_dates.sql`](db/attendance_dates.sql) en el editor SQL de Supabase antes de desplegar.
La vista respeta las políticas RLS de `attendance_logs`.

El buscador de personas ignora los acentos en nombres, apellidos y cédulas.
La letra ñ se distingue de la n y el filtro se activa con tres caracteres.

En escritorio, el botón **Imprimir** junto al contador de asistentes abre el
diálogo de impresión del navegador. Selecciona «Guardar como PDF» para guardar
el listado completo de asistentes de la fecha elegida; la búsqueda no lo filtra.
El listado identifica a bebés, niños y adolescentes junto a sus nombres.
También muestra los totales de asistentes registrados como miembros y visitantes;
los líderes se cuentan en el total general.
El botón se habilita cuando hay asistentes y no hay cambios pendientes de guardar.
El nombre sugerido para el PDF incluye la fecha de asistencia (por ejemplo,
`Asistencia-Ararat-2026-07-15.pdf`); el navegador controla el nombre final.
Al generar o compartir el PDF se envía al canal de Telegram de asistencia un
resumen con la fecha y los totales de miembros, visitantes y asistentes.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
