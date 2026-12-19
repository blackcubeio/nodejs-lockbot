import { Algorithm, LockbotDefault, WebCryptoHash } from '../enums/lockbot';
import { searchRange } from '../helpers/range-search';
import type { IChallenge, ILockbotOptions, ISearchAnswer, ISearchRange, ISolution } from '../interfaces/lockbot';

/**
 * The client side of Lockbot, without any markup: fetch a challenge, find its number, give the solution back.
 * What is shown while it works is the caller's business.
 *
 * The search is spread on several workers, one slice of the numbers each; the first that finds stops the others.
 * Where workers do not exist, the search runs on the calling thread.
 */
export class LockbotService {
    private readonly workersCount: number;
    private readonly activeWorkers: Set<Worker> = new Set();
    private workerUrl: string | null = null;
    private abandonSearch: (() => void) | null = null;

    public constructor(options: ILockbotOptions = {}) {
        let workersCount: number = LockbotDefault.Workers;
        if (typeof Worker !== 'undefined') {
            workersCount = options.workers ?? globalThis.navigator?.hardwareConcurrency ?? LockbotDefault.Workers;
        }
        this.workersCount = Math.max(LockbotDefault.Workers, Math.floor(workersCount));
    }

    /**
     * Asks the server for a challenge (LockbotChallengeHandler of blackcube/lockbot)
     */
    public getChallenge(url: string): Promise<IChallenge> {
        return fetch(url, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
            },
        })
            .then((response: Response) => {
                if (response.ok === false) {
                    throw new Error(`Lockbot challenge refused: HTTP ${response.status}`);
                }
                return response.json();
            })
            .then((challenge: IChallenge) => {
                return challenge;
            });
    }

    /**
     * Finds the number of a challenge by trying every number from 0 to max — max is the maxSecretNumber of the server.
     * Answers null when no number of the range fits, or when stop() is called meanwhile.
     */
    public solveChallenge(challenge: IChallenge, max: number = LockbotDefault.MaxSecretNumber): Promise<ISolution | null> {
        this.stop();

        return new Promise<number | null>((resolve, reject) => {
            const ranges = this.sliceRanges(challenge, max);
            let pendingRanges = ranges.length;
            let isOver = false;
            const finish = (settle: () => void): void => {
                if (isOver === false) {
                    isOver = true;
                    this.releaseWorkers();
                    settle();
                }
            };
            this.abandonSearch = () => {
                finish(() => {
                    resolve(null);
                });
            };
            if (ranges.length === 0) {
                this.abandonSearch();
            }
            ranges.forEach((range: ISearchRange) => {
                this.search(range)
                    .then((found: number | null) => {
                        pendingRanges--;
                        if (found !== null || pendingRanges === 0) {
                            finish(() => {
                                resolve(found);
                            });
                        }
                    })
                    .catch((error: unknown) => {
                        finish(() => {
                            reject(error);
                        });
                    });
            });
        })
            .then((found: number | null) => {
                let solution: ISolution | null = null;
                if (found !== null) {
                    solution = { ...challenge, solution: found };
                }
                return solution;
            });
    }

    /**
     * Asks the server whether a solution is right (LockbotSolutionHandler of blackcube/lockbot)
     */
    public verifySolution(url: string, solution: ISolution): Promise<boolean> {
        return fetch(url, {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                algorithm: solution.algorithm,
                salt: solution.salt,
                hash: solution.hash,
                solution: solution.solution,
            }),
        })
            .then((response: Response) => {
                if (response.ok === false) {
                    throw new Error(`Lockbot solution refused: HTTP ${response.status}`);
                }
                return response.json();
            })
            .then((verdict: { captcha?: boolean }) => {
                return verdict.captcha === true;
            });
    }

    /**
     * The solution on one line, for a form field: <salt>:<hash>:<solution>:<algorithm>
     */
    public stringifySolution(solution: ISolution): string {
        return `${solution.salt}:${solution.hash}:${solution.solution}:${solution.algorithm}`;
    }

    /**
     * Stops the search in progress: its workers are terminated and its promise answers null
     */
    public stop(): void {
        if (this.abandonSearch !== null) {
            this.abandonSearch();
        }
    }

    private releaseWorkers(): void {
        this.activeWorkers.forEach((worker: Worker) => {
            worker.terminate();
        });
        this.activeWorkers.clear();
        if (this.workerUrl !== null) {
            URL.revokeObjectURL(this.workerUrl);
            this.workerUrl = null;
        }
        this.abandonSearch = null;
    }

    private search(range: ISearchRange): Promise<number | null> {
        let search: Promise<number | null>;
        if (this.workersCount > 1) {
            search = this.searchInWorker(range);
        } else {
            search = searchRange(range);
        }
        return search;
    }

    private searchInWorker(range: ISearchRange): Promise<number | null> {
        return new Promise<number | null>((resolve, reject) => {
            const worker = new Worker(this.getWorkerUrl());
            this.activeWorkers.add(worker);
            worker.onmessage = (message: MessageEvent<ISearchAnswer>) => {
                if (message.data.error === undefined) {
                    resolve(message.data.solution);
                } else {
                    reject(new Error(message.data.error));
                }
            };
            worker.onerror = (event: ErrorEvent) => {
                reject(new Error(`Lockbot worker failed: ${event.message}`));
            };
            worker.postMessage(range);
        });
    }

    /**
     * The worker is the search function itself, carried as text in a blob: no worker file to serve beside the bundle.
     */
    private getWorkerUrl(): string {
        if (this.workerUrl === null) {
            const workerSource = [
                `const searchRange = ${searchRange.toString()};`,
                'self.onmessage = (message) => {',
                '    searchRange(message.data)',
                '        .then((solution) => { self.postMessage({ solution: solution }); })',
                '        .catch((error) => { self.postMessage({ solution: null, error: String(error) }); });',
                '};',
            ].join('\n');
            this.workerUrl = URL.createObjectURL(new Blob([workerSource], { type: 'application/javascript' }));
        }
        return this.workerUrl;
    }

    /**
     * Cuts the numbers 0..max in as many slices as there are workers
     */
    private sliceRanges(challenge: IChallenge, max: number): ISearchRange[] {
        const hashName = this.getWebCryptoHash(challenge.algorithm);
        const numbersCount = max + 1;
        const slicesCount = Math.min(this.workersCount, numbersCount);
        const sliceSize = Math.ceil(numbersCount / slicesCount);
        const ranges: ISearchRange[] = [];
        for (let start = 0; start <= max; start += sliceSize) {
            ranges.push({
                hashName: hashName,
                salt: challenge.salt,
                hash: challenge.hash,
                start: start,
                end: Math.min(max, start + sliceSize - 1),
            });
        }
        return ranges;
    }

    private getWebCryptoHash(algorithm: Algorithm): WebCryptoHash {
        let hashName: WebCryptoHash;
        switch (algorithm) {
            case Algorithm.Sha1:
                hashName = WebCryptoHash.Sha1;
                break;
            case Algorithm.Sha256:
                hashName = WebCryptoHash.Sha256;
                break;
            case Algorithm.Sha384:
                hashName = WebCryptoHash.Sha384;
                break;
            case Algorithm.Sha512:
                hashName = WebCryptoHash.Sha512;
                break;
            default:
                throw new Error(`Unsupported algorithm: ${String(algorithm)}`);
        }
        return hashName;
    }
}
