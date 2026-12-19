# The service

One class, `LockbotService`: it fetches a challenge, finds its number, writes the solution for a form and, when asked,
has the server verify it.

```typescript
import { LockbotService } from '@blackcube/lockbot';

const lockbotService = new LockbotService();
```

## A protected form

The button stays disabled until the solution is in its field:

```typescript
submitButton.disabled = true;

lockbotService.getChallenge('/lockbot/challenge')
    .then((challenge: IChallenge) => {
        return lockbotService.solveChallenge(challenge);
    })
    .then((solution: ISolution | null) => {
        if (solution !== null) {
            solutionField.value = lockbotService.stringifySolution(solution);
            submitButton.disabled = false;
        }
    })
    .catch((error: unknown) => {
        // the challenge was refused, or the search failed
    });
```

The server reads the field back with `unserializeSolution()` and verifies it. When the server refuses a challenge
already answered (an extended `Captcha`), the page fetches a new challenge after each submission.

## Methods

| Method | Answers | Role |
|---|---|---|
| `getChallenge(url)` | `Promise<IChallenge>` | `GET url`: the challenge `{algorithm, salt, hash}` |
| `solveChallenge(challenge, max = 1000000)` | `Promise<ISolution \| null>` | tries every number from `0` to `max`; the challenge with its `solution`, or `null` |
| `stringifySolution(solution)` | `string` | `<salt>:<hash>:<solution>:<algorithm>`, for a form field |
| `verifySolution(url, solution)` | `Promise<boolean>` | `POST url` with the solution as JSON: the verdict of the server |
| `stop()` | `void` | stops the search in progress: its promise answers `null` |

## Fetching a challenge

`getChallenge(url)` sends a `GET` with `Accept: application/json` and answers the JSON body as it is. An answer that is
not a success rejects with `Lockbot challenge refused: HTTP <status>`.

## Solving it

`solveChallenge(challenge, max)` tries `0`, `1`, `2`… up to `max` included, and answers the challenge with the number
found as `solution`.

- `max` is the `maxSecretNumber` of the server, `1000000` by default on both sides: a lower value misses the numbers
  above it, a higher one only costs time when nothing fits.
- `null` is "not found": no number up to `max` fits, `max` is below `0`, or the search was stopped.
- It rejects on an error: an algorithm the server does not name (`Unsupported algorithm: <name>`), a worker that fails.
- One instance runs one search at a time: a new `solveChallenge()` stops the one in progress, which answers `null`.

The search runs on workers, one slice of the numbers each: see [workers.md](workers.md).

## The solution for a form

`stringifySolution(solution)` writes the solution on one line: `<salt>:<hash>:<solution>:<algorithm>`. The server
reads it back with `unserializeSolution()` — `blackcube/lockbot` in PHP, `@blackcube/nestjs-lockbot` in NestJS.

## Verifying it

`verifySolution(url, solution)` sends a `POST` with the JSON body `{algorithm, salt, hash, solution}` and answers
`true` when the server answers `{"captcha": true}`, `false` for any other body. An answer that is not a success
rejects with `Lockbot solution refused: HTTP <status>`.

It is for a page that wants the verdict without a form. A server that refuses a challenge already answered (the
`antiReplay()` of an extended `Captcha`) refuses the same solution a second time: verify it, or post it with the form,
not both.

## Stopping

`stop()` terminates the workers of the search in progress; its promise answers `null`. Without a search in progress,
it does nothing. A page that is left while a search runs calls it.

## The contract

```
hash = HMAC(algorithm, key: salt, message: the secret number in decimal)
```

`algorithm` is named as the server names it — `Algorithm.Sha1`, `Sha256`, `Sha384`, `Sha512`, that is `'sha1'`,
`'sha256'`, `'sha384'`, `'sha512'`. The service translates it for WebCrypto (`SHA-256`…); WebCrypto names are refused.
