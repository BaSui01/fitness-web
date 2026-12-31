const utf8Encoder = new TextEncoder();
const utf8Decoder = new TextDecoder('utf-8', { fatal: true });
const CHUNK_SIZE = 8192;

/**
 * Encodes a UTF-8 string into Base64 safely across CJK, emoji, and large payloads
 * without triggering call-stack overflows or legacy escape()/unescape() corruption.
 */
export function encodeUtf8ToBase64(input: string): string {
  const bytes = utf8Encoder.encode(input);
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
    const slice = bytes.subarray(offset, offset + CHUNK_SIZE);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

/**
 * Decodes a Base64 string (including GitHub Contents API multi-line Base64)
 * back into a UTF-8 string.
 */
export function decodeBase64ToUtf8(base64: string): string {
  const cleaned = base64.replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return utf8Decoder.decode(bytes);
}
