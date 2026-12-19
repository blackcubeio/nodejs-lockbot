# Installation

## npm

```bash
npm install @blackcube/lockbot
```

No dependency at run time: the service runs on what the browser gives — `fetch`, `crypto.subtle`, `TextEncoder`,
`Worker`, `Blob` and `URL.createObjectURL`.

## Import

```typescript
import { Algorithm, LockbotService, type IChallenge, type ILockbotOptions, type ISolution } from '@blackcube/lockbot';
```

- One entry point, the package root: a deep import (`@blackcube/lockbot/dist/…`) does not resolve.
- ES module only (`dist/index.es.js`), with its declarations (`dist/types/`). No CommonJS build.
- One class, `LockbotService`; one enum, `Algorithm`; the types `IChallenge`, `ISolution` and `ILockbotOptions`.

## What the browser needs

| Needs | Without it |
|---|---|
| `crypto.subtle` | no search: WebCrypto exists only in a secure context, HTTPS or `localhost` |
| `fetch` | no `getChallenge()`, no `verifySolution()` |
| `Worker` | the search runs on the calling thread, see [workers.md](workers.md) |
| `worker-src blob:` in the Content Security Policy, when there is one | the workers cannot start, see [workers.md](workers.md) |

## The routes of the application

The service talks to two routes of the application, any path. The application adds them with the package of its
framework:

| Route | Yii3, with the handlers of `blackcube/lockbot` | NestJS, with the module `@blackcube/nestjs-lockbot` |
|---|---|---|
| `GET` the challenge | routed to `LockbotChallengeHandler` | a route of the application that answers `captcha.generateChallenge()` |
| `POST` the solution | routed to `LockbotSolutionHandler` | a route of the application that answers `{ captcha: … }` from `captcha.verifySolution()` |

A form that posts the solution in a field needs no `POST` route: the handler of the form reads the field back with
`unserializeSolution()`, in both packages.

## Scripts

```bash
npm run build   # dist/: ES module, source map, declarations
npm test        # solves challenges issued by blackcube/lockbot, no mock — run the build first
```

## Tests

The tests run on the built `dist/index.es.js`: `npm run build` comes first. They need no server, no network and no
environment variable; Node.js has no `Worker`, so the search runs on the calling thread.

| Reference | Cases |
|---|---|
| `blackcube/lockbot` 1.1.0, `generateChallenge()` with numbers up to 50 | 3 challenges, `sha1`, `sha256` and `sha512`, with the number its `verifySolution()` accepted |

The other tests check the rules: a number above `max` is not found, a hash that fits no number answers `null`, an
algorithm the server does not name is refused, a new search abandons the previous one, the line written for a form.
A reference challenge is a measurement: it is never edited to make a test pass. A red test means the service differs
from `blackcube/lockbot`.
