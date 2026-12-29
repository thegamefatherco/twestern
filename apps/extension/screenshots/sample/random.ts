/** Random numbers from 0 to 1 that are the same each time: a mulberry32. */
export const createRandom = (seed: number): (() => number) => {
  let state = seed;
  /* oxlint-disable no-bitwise, unicorn/prefer-math-trunc -- The algorithm works on 32 bits. */
  return () => {
    state = (state + 0x6d_2b_79_f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
  /* oxlint-enable no-bitwise, unicorn/prefer-math-trunc */
};
