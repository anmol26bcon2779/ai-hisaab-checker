import type { ExtractedField, ExtractedHisaab, NumericFieldKey } from '../../src/types/hisaab';

const EXTRACTION_PROMPT = `You are a careful accounting clerk reading a photograph of a traditional Indian retail shop's handwritten daily notebook ("Hisaab" / "Khata" / "Bikri register").

Extract ONLY these seven fields from the image:
1. date: The date written on the page. Normalize to YYYY-MM-DD if day, month, and year are clearly legible. If the year is missing or ambiguous, or if the date is unclear/missing, set value to null and needsConfirmation to true, and put what you see in rawText.
2. sales: Total Sales (may be labeled "Sales", "Sale", "Total Sale", "Bikri", "बिक्री", "कुल बिक्री", "Dukan Sale").
3. commissionsGiven: Commissions Given (may be labeled "Commission", "Commissions", "Comm", "Dalali", "दलाल", "कमीशन").
4. upiPayment: UPI Payments received (may be labeled "UPI", "GPay", "Google Pay", "PhonePe", "Paytm", "QR", "Online", "Digital").
5. cashGivenToSuppliers: Cash Given to Suppliers (may be labeled "Supplier", "Suppliers", "Party", "Vyapari", "Mal", "Cash Paid", "Jama", "व्यापारी", "सप्लायर").
6. previousCash: Previous Cash / Opening Cash (may be labeled "Previous Cash", "Prev Cash", "Opening", "Opening Cash", "Pichla Cash", "Kal ka cash", "पिछला कैश").
7. balanceCash: Balance Cash / Closing Cash written in the notebook (may be labeled "Balance", "Balance Cash", "Closing", "Closing Cash", "Baki", "Cash in Hand", "बाकी", "बैलेंस").

CRITICAL RULES — DO NOT VIOLATE:
- Preserve the EXACT numbers written in the notebook (including decimals/paise if written, e.g., 1450.50).
- NEVER invent, guess, calculate, or extrapolate missing values. Do NOT compute balanceCash yourself — read what is physically written on the page.
- NEVER assume an unreadable or missing number is 0. Only return 0 if "0", "0.00", "Nil", or an explicit zero dash marking an active zero entry is clearly written.
- If a number is smudged, overwritten, partially cut off, ambiguous (e.g., 3 vs 8, 1 vs 7), or missing from the page, set value to null, set needsConfirmation to true, and explain briefly in note.
- If multiple sub-entries exist for one category (for example two supplier cash lines), list what you see in rawText; only sum if clearly labeled as one subtotal, otherwise set needsConfirmation to true with a short note so the shopkeeper can confirm.
- Return ONLY valid JSON matching the requested schema.`;

const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    date: {
      type: 'OBJECT',
      properties: {
        value: { type: 'STRING', nullable: true },
        rawText: { type: 'STRING', nullable: true },
        needsConfirmation: { type: 'BOOLEAN' },
        note: { type: 'STRING', nullable: true },
      },
      required: ['value', 'needsConfirmation'],
    },
    sales: {
      type: 'OBJECT',
      properties: {
        value: { type: 'NUMBER', nullable: true },
        rawText: { type: 'STRING', nullable: true },
        needsConfirmation: { type: 'BOOLEAN' },
        note: { type: 'STRING', nullable: true },
      },
      required: ['value', 'needsConfirmation'],
    },
    commissionsGiven: {
      type: 'OBJECT',
      properties: {
        value: { type: 'NUMBER', nullable: true },
        rawText: { type: 'STRING', nullable: true },
        needsConfirmation: { type: 'BOOLEAN' },
        note: { type: 'STRING', nullable: true },
      },
      required: ['value', 'needsConfirmation'],
    },
    upiPayment: {
      type: 'OBJECT',
      properties: {
        value: { type: 'NUMBER', nullable: true },
        rawText: { type: 'STRING', nullable: true },
        needsConfirmation: { type: 'BOOLEAN' },
        note: { type: 'STRING', nullable: true },
      },
      required: ['value', 'needsConfirmation'],
    },
    cashGivenToSuppliers: {
      type: 'OBJECT',
      properties: {
        value: { type: 'NUMBER', nullable: true },
        rawText: { type: 'STRING', nullable: true },
        needsConfirmation: { type: 'BOOLEAN' },
        note: { type: 'STRING', nullable: true },
      },
      required: ['value', 'needsConfirmation'],
    },
    previousCash: {
      type: 'OBJECT',
      properties: {
        value: { type: 'NUMBER', nullable: true },
        rawText: { type: 'STRING', nullable: true },
        needsConfirmation: { type: 'BOOLEAN' },
        note: { type: 'STRING', nullable: true },
      },
      required: ['value', 'needsConfirmation'],
    },
    balanceCash: {
      type: 'OBJECT',
      properties: {
        value: { type: 'NUMBER', nullable: true },
        rawText: { type: 'STRING', nullable: true },
        needsConfirmation: { type: 'BOOLEAN' },
        note: { type: 'STRING', nullable: true },
      },
      required: ['value', 'needsConfirmation'],
    },
  },
  required: [
    'date',
    'sales',
    'commissionsGiven',
    'upiPayment',
    'cashGivenToSuppliers',
    'previousCash',
    'balanceCash',
  ],
};

function sanitizeNumericField(rawField: unknown): ExtractedField<number> {
  if (!rawField || typeof rawField !== 'object') {
    return {
      value: null,
      needsConfirmation: true,
      note: 'Not detected in image — please enter manually',
    };
  }

  const obj = rawField as Record<string, unknown>;
  const rawText = typeof obj.rawText === 'string' && obj.rawText.trim() ? obj.rawText.trim() : undefined;
  const note = typeof obj.note === 'string' && obj.note.trim() ? obj.note.trim() : undefined;
  let needsConfirmation = Boolean(obj.needsConfirmation);

  let numericValue: number | null = null;
  if (typeof obj.value === 'number' && Number.isFinite(obj.value) && obj.value >= 0) {
    numericValue = Number((Math.round(obj.value * 100) / 100).toFixed(2));
  } else if (typeof obj.value === 'string') {
    const cleaned = obj.value.replace(/[₹,\s]/g, '').trim();
    if (/^\d+(\.\d{1,2})?$/.test(cleaned)) {
      const parsed = Number(cleaned);
      if (Number.isFinite(parsed) && parsed >= 0) {
        numericValue = Number((Math.round(parsed * 100) / 100).toFixed(2));
      }
    }
  }

  // Never silently assume an unreadable/missing field is zero.
  if (numericValue === 0 && needsConfirmation && !rawText) {
    numericValue = null;
  }

  if (numericValue === null) {
    needsConfirmation = true;
  }

  return {
    value: numericValue,
    rawText,
    needsConfirmation,
    note:
      note ??
      (numericValue === null ? 'Missing or unclear in notebook — manual entry required' : undefined),
  };
}

function sanitizeDateField(rawField: unknown): ExtractedField<string> {
  if (!rawField || typeof rawField !== 'object') {
    return {
      value: null,
      needsConfirmation: true,
      note: 'Date not detected — please confirm date',
    };
  }

  const obj = rawField as Record<string, unknown>;
  const rawText = typeof obj.rawText === 'string' && obj.rawText.trim() ? obj.rawText.trim() : undefined;
  const note = typeof obj.note === 'string' && obj.note.trim() ? obj.note.trim() : undefined;
  let needsConfirmation = Boolean(obj.needsConfirmation);
  let dateValue: string | null = null;

  if (typeof obj.value === 'string') {
    const trimmed = obj.value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const [y, m, d] = trimmed.split('-').map(Number);
      const check = new Date(y, m - 1, d);
      if (
        check.getFullYear() === y &&
        check.getMonth() === m - 1 &&
        check.getDate() === d
      ) {
        dateValue = trimmed;
      }
    }
  }

  if (!dateValue) {
    needsConfirmation = true;
  }

  return {
    value: dateValue,
    rawText,
    needsConfirmation,
    note:
      note ??
      (dateValue === null ? 'Date unclear or missing — please select manually' : undefined),
  };
}

export function sanitizeExtractedHisaab(payload: unknown): ExtractedHisaab {
  const data = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  const numericKeys: NumericFieldKey[] = [
    'sales',
    'commissionsGiven',
    'upiPayment',
    'cashGivenToSuppliers',
    'previousCash',
    'balanceCash',
  ];

  const result: ExtractedHisaab = {
    date: sanitizeDateField(data.date),
    sales: sanitizeNumericField(data.sales),
    commissionsGiven: sanitizeNumericField(data.commissionsGiven),
    upiPayment: sanitizeNumericField(data.upiPayment),
    cashGivenToSuppliers: sanitizeNumericField(data.cashGivenToSuppliers),
    previousCash: sanitizeNumericField(data.previousCash),
    balanceCash: sanitizeNumericField(data.balanceCash),
  };

  for (const key of numericKeys) {
    if (result[key].value === null && !result[key].needsConfirmation) {
      result[key].needsConfirmation = true;
    }
  }

  return result;
}

export interface GeminiVisionRequest {
  imageBase64: string;
  mimeType: string;
  apiKey: string;
  model?: string;
}

export class GeminiApiError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 500, code = 'AI_EXTRACTION_FAILED') {
    super(message);
    this.name = 'GeminiApiError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export async function extractHisaabWithGemini({
  imageBase64,
  mimeType,
  apiKey,
  model = 'gemini-2.5-flash',
}: GeminiVisionRequest): Promise<ExtractedHisaab> {
  const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png'];
  const normalizedMime = mimeType.toLowerCase() === 'image/jpg' ? 'image/jpeg' : mimeType.toLowerCase();

  if (!allowedMimeTypes.includes(normalizedMime)) {
    throw new GeminiApiError(
      'Unsupported image format. Please upload a JPG, JPEG, or PNG image.',
      400,
      'INVALID_IMAGE_TYPE'
    );
  }

  if (!imageBase64 || imageBase64.length < 32) {
    throw new GeminiApiError('Image payload is empty or invalid.', 400, 'INVALID_IMAGE_DATA');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: EXTRACTION_PROMPT },
            {
              inline_data: {
                mime_type: normalizedMime,
                data: imageBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: GEMINI_RESPONSE_SCHEMA,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    let errDetail = '';
    try {
      const parsedErr = JSON.parse(errText) as { error?: { message?: string } };
      errDetail = parsedErr?.error?.message ?? '';
    } catch {
      errDetail = errText.slice(0, 200);
    }

    if (response.status === 401 || response.status === 403) {
      throw new GeminiApiError(
        'Gemini API authentication failed. Please check the server GEMINI_API_KEY configuration.',
        502,
        'AI_AUTH_ERROR'
      );
    }
    if (response.status === 429) {
      throw new GeminiApiError(
        'AI extraction rate limit reached. Please wait a moment and try again, or enter values manually.',
        429,
        'AI_RATE_LIMIT'
      );
    }
    throw new GeminiApiError(
      errDetail
        ? `AI service error: ${errDetail}`
        : 'Unable to process image with AI service. Please try again or enter values manually.',
      502,
      'AI_UPSTREAM_ERROR'
    );
  }

  const json = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
      finishReason?: string;
    }>;
  };

  const textPart = json.candidates?.[0]?.content?.parts?.find((p) => typeof p.text === 'string')?.text;
  if (!textPart) {
    throw new GeminiApiError(
      'AI could not read structured fields from this image. Please try a clearer photo or enter values manually.',
      422,
      'AI_EMPTY_RESPONSE'
    );
  }

  let parsedPayload: unknown;
  try {
    const cleanedJson = textPart
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
    parsedPayload = JSON.parse(cleanedJson);
  } catch {
    throw new GeminiApiError(
      'AI returned an unreadable response format. Please retry or enter values manually.',
      422,
      'AI_INVALID_JSON'
    );
  }

  return sanitizeExtractedHisaab(parsedPayload);
}
