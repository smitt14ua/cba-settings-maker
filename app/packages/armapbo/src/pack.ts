import { createHash } from 'crypto'

export interface PboFile {
  name: string
  data: Buffer
}

export interface PackOptions {
  properties?: Record<string, string>
}

const MIME_VERS = 0x56657273

function uint32le(value: number): Buffer {
  const buf = Buffer.allocUnsafe(4)
  buf.writeUInt32LE(value, 0)
  return buf
}

function cstr(s: string): Buffer {
  return Buffer.concat([Buffer.from(s, 'binary'), Buffer.from([0])])
}

export function pack(files: PboFile[], options: PackOptions = {}): Buffer {
  const parts: Buffer[] = []

  const props = options.properties ?? {}
  if (Object.keys(props).length > 0) {
    // Properties entry header: empty filename + 'Vers' + four zero fields
    parts.push(Buffer.from([0]))
    parts.push(uint32le(MIME_VERS))
    parts.push(uint32le(0))
    parts.push(uint32le(0))
    parts.push(uint32le(0))
    parts.push(uint32le(0))
    // Key-value pairs as consecutive asciiz strings
    for (const [k, v] of Object.entries(props)) {
      parts.push(cstr(k))
      parts.push(cstr(v))
    }
    // End of properties: single null byte (empty string)
    parts.push(Buffer.from([0]))
  }

  // File entry headers
  for (const file of files) {
    parts.push(cstr(file.name))
    parts.push(uint32le(0))                 // MIME_NULL — uncompressed
    parts.push(uint32le(0))                 // originalSize (0 = same as dataSize)
    parts.push(uint32le(0))                 // offset (unused, always 0)
    parts.push(uint32le(0))                 // timestamp
    parts.push(uint32le(file.data.length))  // dataSize
  }

  // Null terminator entry: 21 zero bytes (empty filename + 5 × uint32 zeros)
  parts.push(Buffer.alloc(21))

  // Data block
  for (const file of files) {
    parts.push(file.data)
  }

  // Arma SHA1 checksum over entire content produced so far
  const content = Buffer.concat(parts)
  const sha1 = createHash('sha1').update(content).digest()

  return Buffer.concat([content, Buffer.from([0]), sha1])
}
