export type XmlRecord = Record<string, unknown>;

export function isRecord(value: unknown): value is XmlRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readRecord(
  source: XmlRecord | undefined,
  key: string,
): XmlRecord | undefined {
  if (!source) {
    return undefined;
  }

  const exact = source[key];
  if (isRecord(exact)) {
    return exact;
  }

  const entry = Object.entries(source).find(
    ([candidate]) => candidate.toLowerCase() === key.toLowerCase(),
  );
  return entry && isRecord(entry[1]) ? entry[1] : undefined;
}

export function readString(
  source: XmlRecord | undefined,
  key: string,
): string | undefined {
  if (!source) {
    return undefined;
  }

  const exact = source[key];
  if (typeof exact === 'string' || typeof exact === 'number') {
    return String(exact).trim();
  }

  const entry = Object.entries(source).find(
    ([candidate]) => candidate.toLowerCase() === key.toLowerCase(),
  );
  if (
    entry &&
    (typeof entry[1] === 'string' || typeof entry[1] === 'number')
  ) {
    return String(entry[1]).trim();
  }

  return undefined;
}

export function readNumber(
  source: XmlRecord | undefined,
  key: string,
): number | undefined {
  const value = readString(source, key);
  if (!value) {
    return undefined;
  }

  const number = Number(value.replace(',', '.'));
  return Number.isFinite(number) ? number : undefined;
}

export function readDate(
  source: XmlRecord | undefined,
  key: string,
): Date | undefined {
  const value = readString(source, key);
  if (!value) {
    return undefined;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}
