# lockbot — Workers

## Worker count

Computed once, in the constructor (`src/services/lockbot-service.ts:18-24`):

1. `Worker` undefined → `LockbotDefault.Workers`, i.e. 1, whatever the option (lines 19-22).
2. Else `options.workers`, else `navigator.hardwareConcurrency`, else 1 (line 21).
3. Rounded down, at least 1 (line 23).

More than 1 → every slice runs in a worker (`searchInWorker`, `src/services/lockbot-service.ts:165-181`); exactly 1 → the single slice runs on the calling thread (`searchRange` called directly, `src/services/lockbot-service.ts:155-163`). Node.js has no `Worker`: there the search always runs on the calling thread.

## Slices

`sliceRanges` (`src/services/lockbot-service.ts:204-220`): `numbersCount = max + 1`, `slicesCount = min(workers, numbersCount)`, `sliceSize = ceil(numbersCount / slicesCount)`; slices `[start, min(max, start + sliceSize - 1)]`. Each slice is an `ISearchRange` (`src/interfaces/lockbot.ts:27-33`) carrying the WebCrypto hash name, the salt, the hash, `start` and `end`.

## The worker

- Source: built in `getWorkerUrl` (`src/services/lockbot-service.ts:186-199`) from `searchRange.toString()` plus a `self.onmessage` that posts `{ solution }` or `{ solution: null, error }` (`ISearchAnswer`, `src/interfaces/lockbot.ts:38-41`).
- Address: a blob URL, created once per search, revoked in `releaseWorkers` (`src/services/lockbot-service.ts:148-151`).
- One worker per slice, kept in `activeWorkers` (`src/services/lockbot-service.ts:14`) and terminated when the search ends.
- A Content Security Policy must allow `worker-src blob:`, or the service is built with `workers: 1`.

## searchRange

`src/helpers/range-search.ts:10-39`: decodes the expected hash from hexadecimal, imports the salt as an HMAC key (line 27), then signs `String(candidate)` for each candidate from `start` to `end` (lines 29-34) and compares the bytes. Answers the first match or `null`.

It is SELF-CONTAINED (docblock, lines 7-8): it runs in the worker from its own text, without the module around it. Consequences:

- No import, no helper, no constant of the module inside its body.
- The library bundle is not minified (`vite.config.mts:15`), so its text stays readable in the worker.
- The application's bundler must not rewrite `async` functions. Measured on 2026-12-19 with Vite 8 and an application importing `dist/index.es.js`: default target and `es2017` (minified) → the workers find the number; `es2015` → `async` is rewritten with `asyncToGenerator`, declared outside the function, and the worker answers an error (`t is not defined`).

## Do / do not

- Do lower `workers` to leave CPU to the page; do not raise it above the processors, it only adds workers that share them.
- Do not move code out of `searchRange` into a helper: the worker would not have it.
- Do not use `workers: 1` as a fix for a failing worker without reading its error: a CSP refusal and a build target below ES2017 have different fixes.
