# @blackcube/lockbot

Browser side of Blackcube Lockbot, a proof of work captcha. The package is a **service**, without any markup: it
fetches a challenge, finds its number and gives the solution back. What is shown while it works is up to the
application.

The server side is [`blackcube/lockbot`](https://packagist.org/packages/blackcube/lockbot) (Yii3).

## Installation

```bash
npm install @blackcube/lockbot
```

## Usage

```typescript
import { LockbotService } from '@blackcube/lockbot';
import type { IChallenge, ISolution } from '@blackcube/lockbot';

const lockbotService = new LockbotService();

lockbotService.getChallenge('/lockbot/challenge')
    .then((challenge: IChallenge) => {
        return lockbotService.solveChallenge(challenge);
    })
    .then((solution: ISolution | null) => {
        if (solution !== null) {
            hiddenField.value = lockbotService.stringifySolution(solution);
        }
    });
```

## Service

| Method | Returns | Role |
|---|---|---|
| `getChallenge(url)` | `Promise<IChallenge>` | `GET` the challenge: `{algorithm, salt, hash}` |
| `solveChallenge(challenge, max = 1000000)` | `Promise<ISolution \| null>` | Tries every number from `0` to `max`; `null` when none fits or when the search is stopped |
| `verifySolution(url, solution)` | `Promise<boolean>` | `POST` the solution as JSON, reads `{"captcha": bool}` |
| `stringifySolution(solution)` | `string` | `<salt>:<hash>:<solution>:<algorithm>`, for a form field; read back on the server by `unserializeSolution()` of `blackcube/lockbot` |
| `stop()` | `void` | Stops the search in progress: its promise answers `null` |

`max` is the `maxSecretNumber` of the server: a lower value misses the numbers above it.

One instance runs one search at a time: a new `solveChallenge()` stops the previous one.

## Workers

The numbers are cut in slices, one worker per slice; the first worker that finds stops the others.

```typescript
const lockbotService = new LockbotService({ workers: 4 });
```

| Option | Default | Role |
|---|---|---|
| `workers` | `navigator.hardwareConcurrency` | Workers the search is spread on; `1` runs it on the calling thread |

Where `Worker` does not exist, the search runs on the calling thread.

The worker is built from a blob: there is no worker file to serve beside the bundle. A Content Security Policy has to
allow it (`worker-src blob:`), or the service has to be created with `workers: 1`.

## Contract

```
hash = HMAC(algorithm, key: salt, message: the secret number in decimal)
```

`algorithm` is named as the server names it: `sha1`, `sha256`, `sha384`, `sha512`. Any other name is refused.

## License

BSD-3-Clause. See [LICENSE.md](LICENSE.md).
