# lockbot — Integration

## Split

- Package: one service that fetches, solves, writes and verifies. No markup, no configuration file, no module-level state.
- Caller: the routes of the application, the form, its hidden field, its button, what is shown while the search runs, and when `stop()` is called.

## Installation and import

```bash
npm install @blackcube/lockbot
```

```typescript
import { Algorithm, LockbotService, type IChallenge, type ILockbotOptions, type ISolution } from '@blackcube/lockbot';
```

- One entry point: the package root. `package.json:18-23` exports `.` only, for `import`; a deep import is not resolvable, and there is no CommonJS build.
- `src/index.ts:5-15`: the values `Algorithm`, `LockbotService`, the types `IChallenge`, `ILockbotOptions`, `ISolution` (exported apart as types).
- The published archive holds `dist`, `docs`, `llm-doc` and `CHANGELOG.md` (`package.json:24-29`) plus what npm always adds (`package.json`, `README.md`, `LICENSE.md`).

## Browser requirements

| API | Used by | Missing |
|---|---|---|
| `crypto.subtle` (secure context: HTTPS, `localhost`) | `searchRange` | the search rejects |
| `fetch` | `getChallenge`, `verifySolution` | those two reject |
| `Worker`, `Blob`, `URL.createObjectURL` | the workers | the search runs on the calling thread |

## Routes of the application

The application adds the routes with the package of its framework; neither package is a server.

| | Yii3 application, handlers of `blackcube/lockbot` | NestJS application, module `@blackcube/nestjs-lockbot` |
|---|---|---|
| `GET` challenge | `Route::get(...)->action(LockbotChallengeHandler::class)` | the application's controller: `return this.captcha.generateChallenge();` |
| `POST` solution | `Route::post(...)->action(LockbotSolutionHandler::class)`; a JSON body needs the request body parser of the application | the application's controller, `captcha.verifySolution(...)` |
| form field | `$captcha->unserializeSolution($line)` | `captcha.unserializeSolution(line)` |

## Build

| Script (`package.json:36-43`) | Does |
|---|---|
| `npm run build` | `prebuild` (`rimraf ./dist`), then `vite build` (library mode, `vite.config.mts`: `dist/index.es.js` + source map, not minified) and `tsc --emitDeclarationOnly` (`dist/types/`) |
| `npm run build:watch` | `vite build --watch` |
| `npm publish` | `prepublishOnly`: `npm run build` first, so the published `dist/` is built from the published `src/` |
| `npm test` | `node --test test/` on the BUILT `dist/index.es.js`: build first |

## Tests

- File: `test/lockbot-service.test.mjs` (6 tests on 2026-12-19), Node's test runner. No server, no network, no environment variable, no mock. Node has no `Worker`: the search runs on the calling thread.
- Reference: `referenceSolutions` (`test/lockbot-service.test.mjs:10-29`), 3 challenges issued by `blackcube/lockbot` 1.1.0 (`Captcha(0, 50, algorithm)->generateChallenge()`), `sha1` → 25, `sha256` → 19, `sha512` → 3, the numbers its `verifySolution()` accepted. The same challenges as `tests/Support/ReferenceSolutions.php` of the PHP package and the spec of `@blackcube/nestjs-lockbot`.
- Rules checked: a number above `max` is not found, a hash that fits no number answers `null`, a WebCrypto name is refused, a new search abandons the previous one (`null`), the form line.

A reference challenge is a measurement, not an expectation written by hand: never edit one to make a test pass. A red test means the client differs from `blackcube/lockbot`.
