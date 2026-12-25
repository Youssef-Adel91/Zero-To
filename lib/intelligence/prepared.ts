// What a request looks like once it has been checked and its sources chosen:
// the one shape every operation's prompt and answer check is written against.
import type { Operation, Outputs, Request, Source } from './contract.ts'
import type { JsonMode } from './config.ts'
import { SCHEMAS } from './schema.ts'
import { block, sourcesBlock } from './texts.ts'

export type Prepared<K extends Operation> = {
  req: Request<K>
  locale: 'ar' | 'en'
  /** The sources actually sent; a citation of anything else is refused. */
  sources: Source[]
  /** Ids the request carried and this call did not send. */
  omitted: string[]
  ids: Set<string>
  jsonMode: JsonMode
}

export type Handler<K extends Operation> = {
  /** The user turn: the operation's own fields, then the sources. */
  user(prepared: Prepared<K>): string
  /** The checked answer, with the deterministic rules of the operation applied. */
  read(data: unknown, prepared: Prepared<K>): Outputs[K]
}

/**
 * One user turn: scope and locale, the operation's fields, the sources, and
 * the schema as text when the endpoint cannot take a schema itself.
 */
export function compose<K extends Operation>(prepared: Prepared<K>, extra: string[]): string {
  const parts = [
    block('scope', `${prepared.req.scope.kind}:${prepared.req.scope.id}`),
    block('locale', prepared.locale),
    ...extra.filter((line) => line.trim().length > 0),
    sourcesBlock(prepared.sources),
  ]
  if (prepared.jsonMode !== 'schema') {
    parts.push(block('output_schema', JSON.stringify(SCHEMAS[prepared.req.op], null, 2)))
  }
  return parts.join('\n\n')
}

/** A single value in its own block, escaped by the caller where it is data. */
export function field(tag: string, value: string | number | boolean): string {
  return block(tag, String(value))
}
