import { redirect } from 'next/navigation'

/** /trainer is the canonical queue route; this alias keeps old links working. */
export default function QueueAlias() {
  redirect('/trainer')
}
