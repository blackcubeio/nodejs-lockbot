# Workers

The numbers to try are cut in slices, one worker per slice. The first worker that finds the number stops the others.

```typescript
const lockbotService = new LockbotService({ workers: 4 });
```

| Option | Default | Role |
|---|---|---|
| `workers` | `navigator.hardwareConcurrency`, `1` when the browser does not tell | workers the search is spread on; `1` runs it on the calling thread |

## The slices

The numbers `0` to `max` are cut in as many slices as there are workers, never more slices than numbers, of the same
size but the last. Each worker tries its slice from its start.

- A worker that finds the number ends the search: every worker is terminated, the promise answers the solution.
- A worker that reaches the end of its slice without finding lets the others go on; when every slice is done, the
  promise answers `null`.
- A worker that fails ends the search: every worker is terminated, the promise rejects.

## How many workers

- The value is rounded down; below `1`, it is `1`.
- Where `Worker` does not exist (Node.js, an old browser), the option is ignored: the search runs on the calling
  thread.
- With `1` worker, there is no worker: the search runs on the calling thread, one number after the other.

Fewer workers than processors leave CPU to the page, at the price of a longer search.

## The blob

The worker is the search function itself, carried as text in a blob: there is no worker file to serve beside the
bundle. The address of the blob is released when the search ends.

## Content Security Policy

A page with a Content Security Policy has to allow the blob for workers:

```
Content-Security-Policy: worker-src blob:
```

or the service has to be created with `workers: 1`.

## The build target of the application

The search function is sent to the workers as its own text: it has to stay self-contained once the application is
built. A build that rewrites `async` functions into something else (a target below ES2017) moves part of the search
out of that text, and the workers fail (`… is not defined`). Minifying is harmless.

| Application built with Vite | Workers |
|---|---|
| default target | work |
| `build.target: 'es2017'`, minified | work |
| `build.target: 'es2015'` | fail: `async` is rewritten with a helper the worker does not have |

For the same reason, the bundle of this package is not minified.
