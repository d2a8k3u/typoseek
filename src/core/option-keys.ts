import { TyposeekError } from './errors';
import { isObjectRecord } from './paths';

export type OptionKeys<Options> = Readonly<Record<Options extends unknown ? keyof Options : never, unknown>>;

type KnownKeys = Readonly<Record<string, unknown>>;

export function unknownOptionProblem(
  source: Readonly<Record<string, unknown>>,
  knownKeys: KnownKeys,
  option?: string,
): string | undefined {
  const unknownKey = Object.keys(source).find((key) => !Object.hasOwn(knownKeys, key));
  if (unknownKey === undefined) {
    return undefined;
  }
  return `${option === undefined ? unknownKey : `${option}.${unknownKey}`} is not a known option`;
}

export function rejectUnknownOptions(options: unknown, knownKeys: KnownKeys, option?: string): void {
  if (!isObjectRecord(options)) {
    return;
  }
  const problem = unknownOptionProblem(options, knownKeys, option);
  if (problem !== undefined) {
    throw new TyposeekError('INVALID_OPTION', problem);
  }
}
