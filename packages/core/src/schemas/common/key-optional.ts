/**
 * Type-only helpers that keep schema object keys optional in the inferred type.
 * @module key-optional
 * @internal
 */

import type { z } from 'zod';

/**
 * A schema typed as optional for object-key inference, without `ZodOptional`'s `unwrap()`.
 * `unwrap()` is omitted because a required result is the bare inner schema at runtime.
 * @internal
 */
export type KeyOptional<S extends z.ZodType> = Omit<z.ZodOptional<S>, 'unwrap'>;

/**
 * Types a schema as optional so its object key stays optional in the inferred type.
 * Schemas built conditionally return either the required or the optional schema; zod 4
 * infers a required key for that union, where zod 3 inferred an optional one. This keeps the
 * zod 3 inferred form types; runtime validation is unchanged.
 *
 * The cast is type-only. The result omits `ZodOptional.unwrap()`, which would throw on the bare
 * schema returned when the field is required.
 * @internal
 * @param schema - Schema to retype.
 * @returns The same schema, typed as key-optional.
 */
export const asKeyOptional = <S extends z.ZodType>(schema: S) =>
  schema as unknown as KeyOptional<S>;

/**
 * Wraps a schema factory so its result is typed as key-optional. See {@link asKeyOptional}.
 * @internal
 * @param build - Schema factory to wrap.
 * @returns The factory, typed to return a key-optional schema.
 */
export const keyOptional =
  <A extends unknown[], S extends z.ZodType>(build: (...args: A) => S) =>
  (...args: A) =>
    asKeyOptional(build(...args));
