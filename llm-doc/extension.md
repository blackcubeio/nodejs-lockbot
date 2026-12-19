# lockbot — Extension

The package does not extend by configuration: one option (`workers`) and five methods. A new behaviour is a change of the service; a change of the contract (the HMAC, the form line, the JSON of the routes) is made in `blackcube/lockbot` (Yii3 handlers) and `@blackcube/nestjs-lockbot` (NestJS module) too, so that the three keep agreeing.

## Changing the service

In this order:

1. For a change of the contract: change the PHP first and take challenges from it; they become entries of `referenceSolutions` (`test/lockbot-service.test.mjs:10-29`).
2. Change `src/`: the search in `src/helpers/range-search.ts` stays self-contained (see `workers.md`).
3. `npm run build`, then `npm test`: every reference challenge is solved with its number.
4. A change of the workers is checked in a browser: the tests run on the calling thread only.
5. Document it in the page of `docs/` and the part of `llm-doc/` it belongs to, and in `README.md` if the table of topics changes.

Conventions of the existing code to copy: one exit per method (a result variable, one `return`), explicit comparisons (`=== false`, `!== null`), promises chained with `then`/`catch` (no `async` outside `searchRange`), a `switch` with a `default` that throws, a docblock that states the rule.

## What is internal

Not exported from `src/index.ts`, hence not reachable (`package.json` exports the root only):

| Internal | File |
|---|---|
| `WebCryptoHash`, `LockbotDefault` | `src/enums/lockbot.ts:14-27` |
| `ISearchRange`, `ISearchAnswer` | `src/interfaces/lockbot.ts:27-41` |
| `searchRange` | `src/helpers/range-search.ts:10-39` |
| `releaseWorkers`, `search`, `searchInWorker`, `getWorkerUrl`, `sliceRanges`, `getWebCryptoHash` (private methods) | `src/services/lockbot-service.ts:143-241` |

## Not extensible

| Element | Reason |
|---|---|
| algorithms | the four of the server: `sha1`, `sha256`, `sha384`, `sha512` |
| order of the search | from `0` upwards, slice by slice; the server picks the number at random in its range |
| the worker | built from a blob; there is no option for a worker file |
| the request | `fetch` with fixed headers; no option for credentials, extra headers or a timeout — a caller that needs them fetches the challenge itself and passes it to `solveChallenge` |
| the form line | `<salt>:<hash>:<solution>:<algorithm>`, read by `unserializeSolution()` of both packages |
