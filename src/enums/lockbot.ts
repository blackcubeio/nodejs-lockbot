/**
 * The hash algorithms of a challenge, as the server names them
 */
export enum Algorithm {
    Sha1 = 'sha1',
    Sha256 = 'sha256',
    Sha384 = 'sha384',
    Sha512 = 'sha512',
}

/**
 * The same algorithms, as WebCrypto names them
 */
export enum WebCryptoHash {
    Sha1 = 'SHA-1',
    Sha256 = 'SHA-256',
    Sha384 = 'SHA-384',
    Sha512 = 'SHA-512',
}

/**
 * What the service falls back on when the caller says nothing
 */
export enum LockbotDefault {
    MaxSecretNumber = 1000000,
    Workers = 1,
}
