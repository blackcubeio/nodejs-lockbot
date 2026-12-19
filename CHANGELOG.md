# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

## [1.0.0] - 2026-12-19

Initial release.

- `LockbotService`: fetches a proof of work challenge (`getChallenge`), finds its number (`solveChallenge`), writes
  the solution for a form field (`stringifySolution`), asks the server for a verdict (`verifySolution`), stops a
  search (`stop`).
- The search is spread on several workers, one slice of the numbers each, built from a blob; on the calling thread
  where `Worker` does not exist or with `workers: 1`.
- The contract of `blackcube/lockbot` and `@blackcube/nestjs-lockbot`: HMAC keyed by the salt, the number in decimal
  as message, `sha1`, `sha256`, `sha384`, `sha512`.
- Documentation: `docs/` for developers, `llm-doc/` for LLMs, shipped in the package.
- Tested against challenges issued by `blackcube/lockbot`, no mock. No dependency.
