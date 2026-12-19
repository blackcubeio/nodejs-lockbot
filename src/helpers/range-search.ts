import type { ISearchRange } from '../interfaces/lockbot';

/**
 * Tries every number of a range against a challenge: the first whose HMAC (key: the salt, message: the number in
 * decimal) equals the hash, null when none does.
 *
 * SELF-CONTAINED on purpose: this function is also sent to the workers as its own source text. It must not use
 * anything declared outside its body — no import, no helper, no constant of the module.
 */
export function searchRange(range: ISearchRange): Promise<number | null> {
    const encoder = new TextEncoder();
    const expectedBytes = new Uint8Array(range.hash.length / 2);
    for (let index = 0; index < expectedBytes.length; index++) {
        expectedBytes[index] = parseInt(range.hash.substring(index * 2, index * 2 + 2), 16);
    }

    const isExpected = (signature: ArrayBuffer): boolean => {
        const bytes = new Uint8Array(signature);
        let isSame = bytes.length === expectedBytes.length;
        for (let index = 0; index < bytes.length && isSame === true; index++) {
            isSame = bytes[index] === expectedBytes[index];
        }
        return isSame;
    };

    const search = async (): Promise<number | null> => {
        const key = await crypto.subtle.importKey('raw', encoder.encode(range.salt), { name: 'HMAC', hash: { name: range.hashName } }, false, ['sign']);
        let found: number | null = null;
        for (let candidate = range.start; candidate <= range.end && found === null; candidate++) {
            const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(String(candidate)));
            if (isExpected(signature) === true) {
                found = candidate;
            }
        }
        return found;
    };

    return search();
}
