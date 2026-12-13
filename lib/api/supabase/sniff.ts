/**
 * Checks a file's first bytes against the type it claims, so a renamed .exe
 * can't pass as a PDF. The bucket's own MIME list is the second check.
 */
const ZIP = [0x50, 0x4b, 0x03, 0x04]
const OLE = [0xd0, 0xcf, 0x11, 0xe0]

const SIGNATURES: Record<string, (bytes: Uint8Array) => boolean> = {
  'application/pdf': (b) => starts(b, [0x25, 0x50, 0x44, 0x46]),
  'image/png': (b) => starts(b, [0x89, 0x50, 0x4e, 0x47]),
  'image/jpeg': (b) => starts(b, [0xff, 0xd8, 0xff]),
  'image/webp': (b) => starts(b, [0x52, 0x49, 0x46, 0x46]) && starts(b.subarray(8), [0x57, 0x45, 0x42, 0x50]),
  'text/csv': isText,
  'text/plain': isText,
  'application/vnd.ms-excel': (b) => starts(b, OLE),
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': (b) => starts(b, ZIP),
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': (b) => starts(b, ZIP),
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': (b) => starts(b, ZIP),
}

function starts(bytes: Uint8Array, sig: number[]): boolean {
  return sig.every((value, index) => bytes[index] === value)
}

/** Text files have no signature; rule out binaries by the NUL byte. */
function isText(bytes: Uint8Array): boolean {
  return !bytes.subarray(0, 4096).includes(0)
}

export function bytesMatch(mime: string, bytes: Uint8Array): boolean {
  const check = SIGNATURES[mime]
  return check ? check(bytes) : false
}
