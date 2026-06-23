# Bootcamp Argentina

Plataforma web para la experiencia de Bootcamp Argentina, construida con Next.js, React, TypeScript y Supabase.

El sitio está disponible públicamente en:

[bootcamp.ar](https://bootcamp.ar)

## Sobre el Proyecto

Este repositorio contiene la aplicación principal del bootcamp: autenticación, dashboard de participantes, comunidad, clases, equipos, gamificación, leaderboard y herramientas de administración.

La aplicación está preparada para desplegarse en Vercel. Las variables de entorno necesarias se configuran directamente en el entorno de deploy y no forman parte del repositorio.

## Stack

- Next.js
- React
- TypeScript
- Supabase
- Tailwind CSS
- Vercel

## Desarrollo Local

Instalar dependencias:

```bash
npm install
```

Ejecutar el entorno de desarrollo:

```bash
npm run dev
```

Crear un archivo `.env.local` local con las variables necesarias para conectar la aplicación con Supabase y otros servicios externos.

## Deploy

El proyecto está listo para ser importado y desplegado desde Vercel. Para producción, configurar las variables de entorno requeridas desde el panel de Vercel antes de lanzar el deploy.

## Notas

Los archivos locales, credenciales, builds generados y recursos internos que no deben subirse al repositorio están excluidos mediante `.gitignore`.
