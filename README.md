# @blackcube/lockbot

Browser side of Blackcube Lockbot, a proof of work captcha: the server issues a challenge, the browser computes its way
to the number behind it, the server verifies it. The package is a **service**, without any markup: it fetches a
challenge, finds its number on several workers and gives the solution back. What is shown while it works is up to the
application. No dependency.

Documentation: [docs/](docs/index.md) for developers, [llm-doc/](llm-doc/index.md) for LLMs — both shipped in the
package.

## Installation

```bash
npm install @blackcube/lockbot
```

## Usage

```typescript
import { LockbotService, type IChallenge, type ISolution } from '@blackcube/lockbot';

const lockbotService = new LockbotService();

lockbotService.getChallenge('/lockbot/challenge')
    .then((challenge: IChallenge) => {
        return lockbotService.solveChallenge(challenge);
    })
    .then((solution: ISolution | null) => {
        if (solution !== null) {
            solutionField.value = lockbotService.stringifySolution(solution);   // <salt>:<hash>:<solution>:<algorithm>
        }
    });
```

| Topic | | |
|---|---|---|
| Service | `getChallenge`, `solveChallenge`, `verifySolution`, `stringifySolution`, `stop`; the contract with the application | [docs/service.md](docs/service.md) |
| Workers | the slices, how many workers, the calling thread, the blob, the Content Security Policy, the build target | [docs/workers.md](docs/workers.md) |

## Related packages

| Package | |
|---|---|
| [`blackcube/lockbot`](https://packagist.org/packages/blackcube/lockbot) ([GitHub](https://github.com/blackcubeio/lockbot)) | the handlers to add to a Yii3 application |
| [`@blackcube/nestjs-lockbot`](https://www.npmjs.com/package/@blackcube/nestjs-lockbot) ([GitHub](https://github.com/blackcubeio/nestjs-lockbot)) | the module to add to a NestJS application |
| [`blackcube-lockbot`](https://crates.io/crates/blackcube-lockbot) ([GitHub](https://github.com/blackcubeio/rust-lockbot)) | the same captcha for a Rust application, without a web framework |
| [`@blackcube/aurelia-lockbot`](https://www.npmjs.com/package/@blackcube/aurelia-lockbot) ([GitHub](https://github.com/blackcubeio/aurelia-lockbot)) | the browser side for Aurelia 2: an attribute on the form |

## Tests

`npm run build`, then `npm test`: challenges issued by `blackcube/lockbot` and the number it accepted, no mock. See
[docs/installation.md](docs/installation.md).

## License

BSD-3-Clause, see [LICENSE.md](LICENSE.md).
