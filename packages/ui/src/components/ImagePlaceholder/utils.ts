import type { ImagePlaceholderAutoColor, ImagePlaceholderColor } from './types';

export const IMAGE_PLACEHOLDER_AUTO_COLORS = [
  'primary',
  'info',
  'warning',
  'secondary',
  'neutral',
] as const satisfies readonly ImagePlaceholderAutoColor[];

const ALPHANUMERIC_TOKEN_REGEX = /[\p{L}\p{N}]+/gu;
const LEADING_LETTER_REGEX = /^\p{L}/u;
const WHITESPACE_CHAR_REGEX = /^\s$/;

const FNV_OFFSET_BASIS = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

const isWhitespaceAt = (value: string, index: number): boolean => {
  const code = value.charCodeAt(index);

  if (code <= 32) {
    return code === 32 || (code >= 9 && code <= 13);
  }

  if (code < 128) {
    return false;
  }

  return WHITESPACE_CHAR_REGEX.test(value[index] ?? '');
};

const findTrimmedBounds = (
  value: string
): readonly [start: number, end: number] | undefined => {
  let start = 0;
  let end = value.length - 1;

  while (start <= end && isWhitespaceAt(value, start)) {
    start += 1;
  }

  while (end >= start && isWhitespaceAt(value, end)) {
    end -= 1;
  }

  return start <= end ? [start, end] : undefined;
};

const hashNormalizedRange = (
  value: string,
  start: number,
  end: number
): number => {
  let hash = FNV_OFFSET_BASIS;

  for (let index = start; index <= end; index += 1) {
    let code = value.charCodeAt(index);

    if (code >= 128) {
      // Non-ASCII fallback keeps exact parity with String.prototype.toLowerCase()
      const lowered = value.slice(start, end + 1).toLowerCase();
      let unicodeHash = FNV_OFFSET_BASIS;

      for (let i = 0; i < lowered.length; i += 1) {
        unicodeHash ^= lowered.charCodeAt(i);
        unicodeHash = Math.imul(unicodeHash, FNV_PRIME) >>> 0;
      }

      return unicodeHash;
    }

    if (code >= 65 && code <= 90) {
      code += 32;
    }

    hash ^= code;
    hash = Math.imul(hash, FNV_PRIME) >>> 0;
  }

  return hash;
};

const getColorFromTrimmedBounds = (
  value: string,
  bounds: readonly [start: number, end: number] | undefined
): ImagePlaceholderAutoColor => {
  if (!bounds) {
    return 'neutral';
  }

  const [start, end] = bounds;
  const index =
    hashNormalizedRange(value, start, end) %
    IMAGE_PLACEHOLDER_AUTO_COLORS.length;

  return IMAGE_PLACEHOLDER_AUTO_COLORS[index] ?? 'neutral';
};

export const getImagePlaceholderColor = (
  seed: string
): ImagePlaceholderAutoColor =>
  getColorFromTrimmedBounds(seed, findTrimmedBounds(seed));

type ResolveImagePlaceholderColorArgs = {
  color?: ImagePlaceholderColor;
  name: string;
  seed?: string;
};

export const resolveImagePlaceholderColor = ({
  color,
  name,
  seed,
}: ResolveImagePlaceholderColorArgs): ImagePlaceholderColor => {
  if (color) {
    return color;
  }

  if (seed !== undefined) {
    const seedBounds = findTrimmedBounds(seed);

    if (seedBounds) {
      return getColorFromTrimmedBounds(seed, seedBounds);
    }
  }

  return getImagePlaceholderColor(name);
};

const getFirstCodePoints = (value: string, count: 1 | 2): string => {
  const firstCodePoint = value.codePointAt(0);

  if (firstCodePoint === undefined) {
    return '';
  }

  const firstCharLength = firstCodePoint > 0xffff ? 2 : 1;

  if (count === 1 || value.length <= firstCharLength) {
    return value.slice(0, firstCharLength);
  }

  const secondCodePoint = value.codePointAt(firstCharLength);

  if (secondCodePoint === undefined) {
    return value.slice(0, firstCharLength);
  }

  const secondCharLength = secondCodePoint > 0xffff ? 2 : 1;

  return value.slice(0, firstCharLength + secondCharLength);
};

export const getImagePlaceholderInitials = (name: string): string => {
  let firstLetterToken: string | undefined;
  let secondLetterToken: string | undefined;
  let firstFallbackToken: string | undefined;
  let secondFallbackToken: string | undefined;

  for (const match of name.matchAll(ALPHANUMERIC_TOKEN_REGEX)) {
    const token = match[0];

    if (LEADING_LETTER_REGEX.test(token)) {
      if (firstLetterToken === undefined) {
        firstLetterToken = token;
      } else {
        secondLetterToken = token;
        break;
      }

      continue;
    }

    if (firstLetterToken !== undefined) {
      break;
    }

    if (firstFallbackToken === undefined) {
      firstFallbackToken = token;
    } else if (secondFallbackToken === undefined) {
      secondFallbackToken = token;
    }
  }

  const firstToken = firstLetterToken ?? firstFallbackToken;

  if (firstToken === undefined) {
    return '';
  }

  const secondToken =
    firstLetterToken !== undefined ? secondLetterToken : secondFallbackToken;

  if (secondToken !== undefined) {
    return `${getFirstCodePoints(firstToken, 1)}${getFirstCodePoints(secondToken, 1)}`.toLocaleUpperCase();
  }

  return getFirstCodePoints(firstToken, 2).toLocaleUpperCase();
};
