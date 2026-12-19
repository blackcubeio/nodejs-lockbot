import type { Algorithm } from '../enums/lockbot';

/**
 * What the server issues: hash = HMAC(algorithm, key: salt, message: the secret number in decimal)
 */
export interface IChallenge {
    algorithm: Algorithm;
    salt: string;
    hash: string;
}

/**
 * The challenge with the number found: what the server verifies
 */
export interface ISolution extends IChallenge {
    solution: number;
}

export interface ILockbotOptions {
    /** Workers the search is spread on. Default: the logical processors of the machine. */
    workers?: number;
}

/**
 * One slice of the numbers to try, as a worker receives it
 */
export interface ISearchRange {
    hashName: string;
    salt: string;
    hash: string;
    start: number;
    end: number;
}

/**
 * What a worker posts back: the number found in its slice, null when it is not there
 */
export interface ISearchAnswer {
    solution: number | null;
    error?: string;
}
