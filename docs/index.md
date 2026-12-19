# Documentation — @blackcube/lockbot

Lockbot is a proof of work captcha. The server picks a secret number, sends its HMAC and the key of that HMAC; the
browser tries the numbers one after the other until its own HMAC is the same, and posts the number it stopped on. No
image, no third party: the price of a form is a few seconds of computation, paid by the browser.

This package is the browser side, as a service: no markup, no component.

## What this package gives you

```
  the application: Yii3 with blackcube/lockbot,           browser, with this package
  or NestJS with @blackcube/nestjs-lockbot
  GET  challenge  → {algorithm, salt, hash}             ←    lockbotService.getChallenge(url)
                                                             lockbotService.solveChallenge(challenge)
                                                               → {algorithm, salt, hash, solution}
  form field      <salt>:<hash>:<solution>:<algorithm>  ←    lockbotService.stringifySolution(solution)
  POST solution   → {"captcha": bool}                   ←    lockbotService.verifySolution(url, solution)
```

## Contents

| File | Topic |
|---|---|
| [installation.md](installation.md) | Install, import, what the browser needs, the routes of the application, the tests |
| [service.md](service.md) | Fetching a challenge, solving it, the solution for a form, verifying it, stopping a search, the contract |
| [workers.md](workers.md) | The slices, how many workers, the calling thread, the blob, the Content Security Policy, the build target |

## When to use what

| You want to… | Use |
|---|---|
| Protect a form | `getChallenge`, `solveChallenge`, then `stringifySolution` in a hidden field; the server reads it back |
| Know the answer before sending anything | `verifySolution(url, solution)` |
| Leave a page while a search runs | `stop()` |
| Less CPU taken from the page | `new LockbotService({ workers: 2 })` |
| No worker at all | `new LockbotService({ workers: 1 })`: the search runs on the calling thread |
| An Aurelia 2 form that does it all | `@blackcube/aurelia-lockbot`, built on this service |

## Conventions

- **A service, no markup.** Nothing is drawn: a button to disable, a field to fill, a message to show are the
  application's.
- **Promises, never callbacks.** Every network call and every search answers a promise.
- **`null` is "not found".** `solveChallenge()` answers `null` when no number fits or when the search is stopped; it
  rejects only on an error.
- **The algorithm is named as the server names it**: `sha1`, `sha256`, `sha384`, `sha512`. The service translates for
  WebCrypto; any other name is refused.
- **One search at a time per instance.** A new `solveChallenge()` stops the one in progress.
- **Same numbers as the server.** The tests solve challenges issued by `blackcube/lockbot`: see
  [installation.md](installation.md).
