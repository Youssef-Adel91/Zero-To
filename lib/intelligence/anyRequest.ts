// The contract's Request for any one operation, as a union the compiler can
// narrow. `Request<Operation>` is not that union: it puts every input type in
// one object, so `switch (request.op)` narrows nothing. This mapped type keeps
// each operation's input attached to its own literal `op`.
import type { Operation, Request } from './contract.ts'

export type AnyRequest = { [K in Operation]: Request<K> }[Operation]
