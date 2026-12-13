import type { Types } from 'mongoose';

type Serialized<T> = T extends Date
  ? T
  : T extends Types.ObjectId
    ? string
    : T extends (infer U)[]
      ? Serialized<U>[]
      : T extends object
        ? { [K in keyof T]: Serialized<T[K]> }
        : T;

export type WithId<T> = Serialized<T> & { id: string };

function serializeIds(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value;
  if (Array.isArray(value)) return value.map(serializeIds);

  if (typeof value === 'object') {
    const maybeObjectId = value as { toHexString?: () => string };
    if (typeof maybeObjectId.toHexString === 'function') {
      return maybeObjectId.toHexString();
    }

    const output: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (key === '__v') continue;
      if (key === '_id') {
        output.id = serializeIds(nested);
        continue;
      }
      output[key] = serializeIds(nested);
    }
    return output;
  }

  return value;
}

export function toDTO<T>(doc: unknown): WithId<T> {
  const source = doc as { toObject?: (options?: Record<string, unknown>) => unknown };
  const plain =
    typeof source?.toObject === 'function' ? source.toObject({ virtuals: false }) : doc;
  return serializeIds(plain) as WithId<T>;
}

export function toDTOList<T>(docs: unknown[]): WithId<T>[] {
  return docs.map((doc) => toDTO<T>(doc));
}
