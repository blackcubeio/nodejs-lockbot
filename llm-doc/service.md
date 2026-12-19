# lockbot — Service

`LockbotService` (`src/services/lockbot-service.ts:12`). One instance per page or per form; it holds the workers of its search in progress.

## Constructor

`new LockbotService(options: ILockbotOptions = {})` (`src/services/lockbot-service.ts:18-24`). The only option is `workers`: see `workers.md`.

## Methods

| Method | Lines | Answers | Behaviour |
|---|---|---|---|
| `getChallenge(url)` | `src/services/lockbot-service.ts:29-45` | `Promise<IChallenge>` | `GET` with `Accept: application/json`; the JSON body as it is, not checked. Not `ok` → rejects `Lockbot challenge refused: HTTP <status>` (line 38). |
| `solveChallenge(challenge, max = 1000000)` | `src/services/lockbot-service.ts:51-97` | `Promise<ISolution \| null>` | Stops the search in progress (line 52), tries `0..max` included, answers `{...challenge, solution}` (lines 90-96) or `null`. |
| `verifySolution(url, solution)` | `src/services/lockbot-service.ts:102-125` | `Promise<boolean>` | `POST` JSON `{algorithm, salt, hash, solution}` (lines 109-114). Not `ok` → rejects `Lockbot solution refused: HTTP <status>` (line 118). `true` only when the body has `captcha === true` (line 123). |
| `stringifySolution(solution)` | `src/services/lockbot-service.ts:130-132` | `string` | `<salt>:<hash>:<solution>:<algorithm>` |
| `stop()` | `src/services/lockbot-service.ts:137-141` | `void` | Ends the search in progress: workers terminated, its promise answers `null`. No search → nothing. |

## solveChallenge, in detail

- Slices are computed first (`src/services/lockbot-service.ts:55`, `sliceRanges` at 204-220); an unknown algorithm throws there, inside the promise executor, so the promise rejects.
- No slice (`max` below 0) → answers `null` at once (lines 70-72).
- A slice that finds → the search ends with that number (line 77); every slice done without finding → `null`.
- A slice that fails (worker error, WebCrypto error) → the search ends and the promise rejects (lines 83-87).
- Ending, in every case, goes through `releaseWorkers` (`src/services/lockbot-service.ts:143-153`): workers terminated, blob URL revoked, `abandonSearch` cleared. The first ending wins; the others are ignored (`isOver`, lines 57-64).

## Types

| Type | Lines | Shape |
|---|---|---|
| `IChallenge` | `src/interfaces/lockbot.ts:6-10` | `{ algorithm: Algorithm; salt: string; hash: string }` — `salt` and `hash` in hexadecimal, as the server sends them |
| `ISolution` | `src/interfaces/lockbot.ts:15-17` | `IChallenge` + `solution: number` |
| `ILockbotOptions` | `src/interfaces/lockbot.ts:19-22` | `{ workers?: number }` |
| `Algorithm` | `src/enums/lockbot.ts:4-9` | `Sha1 = 'sha1'`, `Sha256 = 'sha256'`, `Sha384 = 'sha384'`, `Sha512 = 'sha512'` |

## With the application

| Client | Yii3 application, handlers of `blackcube/lockbot` | NestJS application, module `@blackcube/nestjs-lockbot` |
|---|---|---|
| `getChallenge(url)` | a route to `LockbotChallengeHandler` | a route of the application answering `captcha.generateChallenge()` |
| `verifySolution(url, solution)` | a route to `LockbotSolutionHandler`, `{"captcha": bool}` | a route of the application answering `{ captcha }` from `captcha.verifySolution(...)` |
| `stringifySolution(solution)` in a form field | `Captcha::unserializeSolution()` then `verifySolution()` | `captcha.unserializeSolution()` then `verifySolution()` |
| `max` of `solveChallenge` | `maxSecretNumber` (default 1000000) | `maxSecretNumber` (default 1000000) |

An application whose `Captcha` refuses a challenge already answered (`antiReplay()` overridden) refuses a solution that was first checked with `verifySolution` and then posted with a form: one or the other.

## Do / do not

- Do pass the server's `maxSecretNumber` as `max` when it is not the default.
- Do call `stop()` when the page or the form goes away while a search runs.
- Do not compare `solution` to `null` with a truthy test: `0` is a valid solution.
- Do not pass a WebCrypto name (`'SHA-256'`) as `algorithm`: it is refused.
