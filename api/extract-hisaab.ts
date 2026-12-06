import type { IncomingMessage, ServerResponse } from 'node:http';
import { extractHisaabWithGemini, GeminiApiError } from './_lib/geminiVision.js';

interface ApiRequest extends IncomingMessage {
  body?: unknown;
}

interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (data: unknown) => void;
}

function sendJson(res: ApiResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: ApiRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body) as Record<string, unknown>;
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;
  const maxBytes = 12 * 1024 * 1024; // 12 MB limit for base64 image payloads

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > maxBytes) {
      throw new GeminiApiError(
        'Uploaded image is too large. Please keep images under 8 MB.',
        413,
        'PAYLOAD_TOO_LARGE'
      );
    }
    chunks.push(buf);
  }

  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, {
      error: 'Method not allowed. Use POST.',
      code: 'METHOD_NOT_ALLOWED',
    });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    sendJson(res, 503, {
      error:
        'AI extraction is not configured on this server (GEMINI_API_KEY is missing). You can continue with Manual Entry.',
      code: 'AI_NOT_CONFIGURED',
    });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64 : '';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType : '';

    const extracted = await extractHisaabWithGemini({
      imageBase64,
      mimeType,
      apiKey,
      model: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
    });

    sendJson(res, 200, { extracted });
  } catch (err) {
    if (err instanceof GeminiApiError) {
      sendJson(res, err.statusCode, { error: err.message, code: err.code });
      return;
    }
    if (err instanceof SyntaxError) {
      sendJson(res, 400, { error: 'Invalid JSON request body.', code: 'BAD_REQUEST' });
      return;
    }
    sendJson(res, 500, {
      error: 'Unexpected error while analyzing the hisaab image. Please enter values manually.',
      code: 'INTERNAL_ERROR',
    });
  }
}
