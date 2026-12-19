# @blackcube/lockbot — LLM index

**Role:** browser side of Blackcube Lockbot, a proof of work captcha. A service without markup: it fetches a challenge `{algorithm, salt, hash}`, finds the number whose HMAC is `hash` by trying `0..max` on several workers, writes the solution for a form field, and can ask the server for a verdict. The routes it calls are added to the application by a package: the handlers of `blackcube/lockbot` in a Yii3 application, the module `@blackcube/nestjs-lockbot` in a NestJS application. None of them is a server.

## Package card

| | |
|---|---|
| Package | `@blackcube/lockbot` (`package.json:2`) |
| Entry | `src/index.ts` — `LockbotService`, `Algorithm`, and the types `IChallenge`, `ISolution`, `ILockbotOptions`; nothing else is public (`package.json:18-23`: one `exports` entry) |
| Class | `LockbotService` (`src/services/lockbot-service.ts:12`): `getChallenge`, `solveChallenge`, `verifySolution`, `stringifySolution`, `stop` |
| Options | `ILockbotOptions` (`src/interfaces/lockbot.ts:19-22`): `workers`, optional |
| Defaults | `max` 1000000, workers 1 when nothing else is known (`src/enums/lockbot.ts:24-27`); workers = `navigator.hardwareConcurrency` when it exists (`src/services/lockbot-service.ts:21`) |
| Requires | nothing at runtime (`package.json` has no `dependencies`): `fetch`, `crypto.subtle` (secure context), `TextEncoder`; `Worker`, `Blob`, `URL.createObjectURL` for the workers |
| Format | ES module only, `dist/index.es.js`, declarations `dist/types/index.d.ts` (`package.json:16-23`); not minified (`vite.config.mts:15`) |
| Application side | `blackcube/lockbot` (Packagist, GitHub `blackcubeio/lockbot`): handlers for a Yii3 application; `@blackcube/nestjs-lockbot` (npm, GitHub `blackcubeio/nestjs-lockbot`): a module for a NestJS application |
| Built on it | `@blackcube/aurelia-lockbot`: the attribute `lockbot-security` for an Aurelia 2 form |
| License | BSD-3-Clause |

## Rules

- No markup: the service draws nothing; a button, a field, a message are the caller's.
- Promises only. `solveChallenge` answers `null` for "not found" (no number up to `max`, `max` below 0, search stopped) and rejects only on an error (`src/services/lockbot-service.ts:51-97`).
- The algorithm is the server's name, `sha1` / `sha256` / `sha384` / `sha512` (`src/enums/lockbot.ts:4-9`); it is translated to the WebCrypto name (`src/services/lockbot-service.ts:222-241`). Any other name, WebCrypto names included, rejects `Unsupported algorithm: <name>` (`src/services/lockbot-service.ts:238`).
- One search per instance: `solveChallenge` calls `stop()` first (`src/services/lockbot-service.ts:52`); the abandoned promise answers `null`.
- The contract: `hash = HMAC(algorithm, key: salt, message: the number in decimal)` (`src/interfaces/lockbot.ts:4`, `src/helpers/range-search.ts:27-30`). Same order as `hash_hmac(algorithm, number, salt)` of the PHP.
- `searchRange` (`src/helpers/range-search.ts:10-39`) is sent to the workers as its own source text (`src/services/lockbot-service.ts:189`): it must stay self-contained — no import, no helper, no module constant — and the application that bundles the package must not rewrite `async` functions (target ES2017 or later).
- `max` must be the `maxSecretNumber` of the server: a lower value misses numbers.

## Parts

| File | Content | Read when |
|---|---|---|
| `service.md` | The five methods, what they send and answer, the errors, the form line, the verdict, stopping, the contract. | before calling the service or wiring it to a form |
| `workers.md` | The slices, the worker count, the calling thread, the blob, the Content Security Policy, the build target of the application. | before choosing a worker count or when the workers fail |
| `integration.md` | Installation, format, what the browser needs, the routes of the application, build, tests and their references. | before plugging the package in or running its tests |
| `extension.md` | What is internal, what does not extend, how a change is made. | before changing the service |
