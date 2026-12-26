// Small HTTP helpers shared by the Edge Functions. No Deno or npm imports, so Node can test them.

export class BodyError extends Error {
  constructor(
    public status: 400 | 413,
    message: string
  ) {
    super(message);
  }
}

/**
 * Reads a JSON request body of at most `maxBytes`. Stops reading as soon as the limit is passed,
 * so an oversized upload is never held in memory or parsed.
 */
export async function readJson(req: Request, maxBytes: number): Promise<unknown> {
  const declared = Number(req.headers.get('content-length') ?? '');
  if (Number.isFinite(declared) && declared > maxBytes) throw new BodyError(413, 'Request too large');
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (req.body) {
    const reader = req.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new BodyError(413, 'Request too large');
      }
      chunks.push(value);
    }
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    bytes.set(c, at);
    at += c.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new BodyError(400, 'Invalid JSON');
  }
}
