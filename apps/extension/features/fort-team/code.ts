/** A team's code: whoever has it can read and send the team's moves. */

/** Crockford's base 32, without letters that look like numbers. Five bits for each character. */
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const CODE_LENGTH = 16;
const GROUP_LENGTH = 4;

const LOOKALIKES: Readonly<Record<string, string>> = {
  I: "1",
  L: "1",
  O: "0",
};

const inGroups = (characters: string): string =>
  characters.replaceAll(
    new RegExp(`.{${GROUP_LENGTH}}(?=.)`, "gu"),
    (group) => `${group}-`
  );

/** A new code of 80 random bits, such as "7Q2M-K0XD-94TB-HWZE". Too many to guess. */
export const createTeamCode = (): string => {
  const random = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  // 256 is a multiple of 32, so every character is as likely as the others.
  return inGroups(
    [...random].map((byte) => ALPHABET[byte % ALPHABET.length]).join("")
  );
};

/** The code in what the user typed or pasted, or null when it isn't one. */
export const parseTeamCode = (text: string): string | null => {
  const characters = [...text.toUpperCase().replaceAll(/[\s-]/gu, "")].map(
    (character) => LOOKALIKES[character] ?? character
  );
  return characters.length === CODE_LENGTH &&
    characters.every((character) => ALPHABET.includes(character))
    ? inGroups(characters.join(""))
    : null;
};
