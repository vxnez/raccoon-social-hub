# vaan.afk — raccoon-social-hub

Página estática de vaan.afk, desplegada en Vercel.

## Desarrollo local

```bash
npm run dev
```

Abre `http://127.0.0.1:4173`. Los feeds de Twitch, Kick y TikTok se sirven en `/api/feeds/*`.

## Feeds y secretos

Los secretos viven solo en el servidor. Copia `.env.example` y configura las variables en Vercel.

| Feed | API oficial | Variables |
| --- | --- | --- |
| Clips de Twitch (`vaanafk`) | Helix Get Clips | `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET` |
| Canal de Kick (`vaanafk`) | Kick Public API | `KICK_CLIENT_ID`, `KICK_CLIENT_SECRET` |
| TikToks (`@vaan.afk`) | TikTok Display API | `TIKTOK_ACCESS_TOKEN`, o `TIKTOK_CLIENT_KEY` + `TIKTOK_CLIENT_SECRET` + `TIKTOK_REFRESH_TOKEN` |

La API pública de Kick no incluye un listado de clips. Con las credenciales, el servidor confirma el canal y el sitio muestra el estado vacío con enlace a `https://kick.com/vaanafk/clips`.

Sin esas variables, cada feed muestra un estado vacío en español. La lista exacta de variables queda solo en este README y en `.env.example`. No se inventan clips, TikToks ni cifras.

## Estado en directo y seguidores

`/api/status` consulta fuentes oficiales o públicas:

| Red | Directo | Seguidores o miembros |
| --- | --- | --- |
| Twitch | Helix Get Streams, con `TWITCH_CLIENT_ID` y `TWITCH_CLIENT_SECRET` | Helix Get Channel Followers (`total`), con las mismas credenciales |
| Kick | Canal oficial, campo `stream.is_live`, con `KICK_CLIENT_ID` y `KICK_CLIENT_SECRET` | La API oficial no publica seguidores |
| TikTok | La Display API no expone el directo | `follower_count` si el token tiene `user.info.stats` |
| Instagram | No hay lectura pública de directo | Graph API con `INSTAGRAM_ACCESS_TOKEN` e `INSTAGRAM_USER_ID` |
| Discord | No aplica como directo | Invitación pública `with_counts`: miembros y personas en línea |

Si falta un secreto, la red queda en desconocido y la página muestra que el directo o los seguidores no se pueden leer todavía. La lista exacta de variables no se publica en la página. No se inventa el estado ni el conteo.
