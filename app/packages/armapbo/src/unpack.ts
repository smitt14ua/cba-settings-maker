import { createHash } from 'crypto'

export interface PboFile {
  name: string
  data: Buffer
}

export interface UnpackResult {
  properties: Record<string, string>
  files: PboFile[]
}

const MIME_VERS = 0x56657273

export function unpack(buffer: Buffer): UnpackResult {
  let pos = 0

  function readCStr(): string {
    const start = pos
    while (pos < buffer.length && buffer[pos] !== 0) pos++
    const str = buffer.toString('binary', start, pos)
    pos++ // consume null terminator
    return str
  }

  function readUInt32(): number {
    const val = buffer.readUInt32LE(pos)
    pos += 4
    return val
  }

  const properties: Record<string, string> = {}
  const entries: Array<{ name: string; dataSize: number }> = []
  let first = true

  while (pos < buffer.length) {
    const name = readCStr()
    const mimeType = readUInt32()
    readUInt32() // originalSize
    readUInt32() // offset
    readUInt32() // timestamp
    const dataSize = readUInt32()

    // All-zero entry marks end of header
    if (name === '' && mimeType === 0 && dataSize === 0) break

    if (first && name === '' && mimeType === MIME_VERS) {
      // Properties entry: read consecutive key-value asciiz pairs
      while (pos < buffer.length) {
        const key = readCStr()
        if (key === '') break
        properties[key] = readCStr()
      }
    } else if (name !== '') {
      entries.push({ name, dataSize })
    }

    first = false
  }

  const files: PboFile[] = []
  for (const entry of entries) {
    files.push({
      name: entry.name,
      data: Buffer.from(buffer.subarray(pos, pos + entry.dataSize)),
    })
    pos += entry.dataSize
  }

  // Verify SHA1 if checksum bytes are present (null + 20 bytes)
  if (pos + 21 === buffer.length && buffer[pos] === 0) {
    const expected = buffer.subarray(pos + 1, pos + 21)
    const actual = createHash('sha1').update(buffer.subarray(0, pos)).digest()
    if (!actual.equals(expected)) {
      throw new Error('PBO checksum mismatch')
    }
  }

  return { properties, files }
}
