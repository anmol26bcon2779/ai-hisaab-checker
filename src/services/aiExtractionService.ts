import type { ExtractedHisaab } from '../types/hisaab';
import { getTodayISODate } from '../lib/accounting';

export interface AiServiceStatus {
  aiConfigured: boolean;
  checked: boolean;
}

export class ExtractionServiceError extends Error {
  code: string;
  isConfigurationError: boolean;

  constructor(message: string, code = 'EXTRACTION_ERROR', isConfigurationError = false) {
    super(message);
    this.name = 'ExtractionServiceError';
    this.code = code;
    this.isConfigurationError = isConfigurationError;
  }
}

export async function checkAiServiceHealth(): Promise<AiServiceStatus> {
  try {
    const response = await fetch('/api/health', { method: 'GET' });
    if (!response.ok) {
      return { aiConfigured: false, checked: true };
    }
    const data = (await response.json()) as { aiConfigured?: boolean };
    return {
      aiConfigured: Boolean(data.aiConfigured),
      checked: true,
    };
  } catch {
    return { aiConfigured: false, checked: true };
  }
}

export function validateHisaabImageFile(file: File): string | null {
  const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
  const validExtensions = /\.(jpe?g|png)$/i;

  if (!validTypes.includes(file.type.toLowerCase()) && !validExtensions.test(file.name)) {
    return 'Unsupported file type. Please upload a JPG, JPEG, or PNG photograph.';
  }

  const maxSizeBytes = 8 * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return 'Image file is larger than 8 MB. Please upload a smaller or compressed photo.';
  }

  if (file.size === 0) {
    return 'Selected file is empty.';
  }

  return null;
}

function fileToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Unexpected image encoding format.'));
        return;
      }
      const commaIdx = reader.result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Invalid image data URL.'));
        return;
      }
      const header = reader.result.slice(0, commaIdx);
      const mimeMatch = /^data:([^;]+);base64$/i.exec(header);
      const mimeType =
        mimeMatch?.[1] ||
        (file.type && file.type !== '' ? file.type : 'image/jpeg');
      const base64 = reader.result.slice(commaIdx + 1);
      resolve({ base64, mimeType });
    };
    reader.readAsDataURL(file);
  });
}

export async function extractHisaabFromImage(file: File): Promise<ExtractedHisaab> {
  const validationError = validateHisaabImageFile(file);
  if (validationError) {
    throw new ExtractionServiceError(validationError, 'INVALID_FILE', false);
  }

  const { base64, mimeType } = await fileToBase64(file);

  let response: Response;
  try {
    response = await fetch('/api/extract-hisaab', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        imageBase64: base64,
        mimeType,
      }),
    });
  } catch {
    throw new ExtractionServiceError(
      'Unable to reach the AI extraction endpoint. Check your connection or enter values manually.',
      'NETWORK_ERROR',
      false
    );
  }

  const payload = (await response.json().catch(() => ({}))) as {
    extracted?: ExtractedHisaab;
    error?: string;
    code?: string;
  };

  if (!response.ok || !payload.extracted) {
    const code = payload.code ?? 'EXTRACTION_FAILED';
    const isConfig = code === 'AI_NOT_CONFIGURED';
    throw new ExtractionServiceError(
      payload.error || 'AI extraction failed. Please try again or enter values manually.',
      code,
      isConfig
    );
  }

  return payload.extracted;
}

export function createEmptyManualExtraction(): ExtractedHisaab {
  return {
    date: {
      value: getTodayISODate(),
      needsConfirmation: true,
      note: 'Manual entry — verify date',
    },
    sales: {
      value: null,
      needsConfirmation: true,
      note: 'Enter value from notebook',
    },
    commissionsGiven: {
      value: null,
      needsConfirmation: true,
      note: 'Enter value from notebook (enter 0 if none)',
    },
    upiPayment: {
      value: null,
      needsConfirmation: true,
      note: 'Enter value from notebook (enter 0 if none)',
    },
    cashGivenToSuppliers: {
      value: null,
      needsConfirmation: true,
      note: 'Enter value from notebook (enter 0 if none)',
    },
    previousCash: {
      value: null,
      needsConfirmation: true,
      note: 'Enter opening cash from notebook',
    },
    balanceCash: {
      value: null,
      needsConfirmation: true,
      note: 'Enter closing balance written in notebook',
    },
  };
}
