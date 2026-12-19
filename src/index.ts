import { Algorithm } from './enums/lockbot';
import type { IChallenge, ILockbotOptions, ISolution } from './interfaces/lockbot';
import { LockbotService } from './services/lockbot-service';

export {
    Algorithm,
    LockbotService
};

/** The interfaces: named apart, as a bundler transpiling file by file cannot tell them from the values. */
export type {
    IChallenge,
    ILockbotOptions,
    ISolution
};
