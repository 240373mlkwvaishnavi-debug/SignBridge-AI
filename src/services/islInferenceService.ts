const DEFAULT_ISL_API_URL = 'https://creator-090-isl-api.hf.space';
const ISL_API_URL = (
  import.meta.env.VITE_ISL_API_URL?.trim() || DEFAULT_ISL_API_URL
).replace(/\/+$/, '');
const HEALTH_TIMEOUT_MS = 30_000;
const INFERENCE_TIMEOUT_MS = 90_000;
const REQUIRED_FRAME_COUNT = 16;

export interface ISLRecognitionResult {
  prediction: string;
  confidence: number;
  top_k: Array<{
    class: string;
    confidence: number;
  }>;
}

interface ISLHealthResponse {
  status: string;
  model_loaded: boolean;
}

class ISLApiError extends Error {
  constructor(
    message: string,
    readonly statusCode?: number
  ) {
    super(message);
    this.name = 'ISLApiError';
  }
}

async function requestJson(
  path: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<unknown> {
  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const abortRequest = () => controller.abort();
  externalSignal?.addEventListener('abort', abortRequest, { once: true });

  try {
    const response = await fetch(`${ISL_API_URL}${path}`, {
      ...init,
      signal: controller.signal,
    });

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      body = null;
    }

    if (!response.ok) {
      const detail =
        body && typeof body === 'object' && 'detail' in body
          ? (body as { detail?: unknown }).detail
          : undefined;
      const message =
        typeof detail === 'string' && detail.trim()
          ? detail
          : `The ISL API returned HTTP ${response.status}.`;

      if (response.status === 502 || response.status === 503 || response.status === 504) {
        throw new ISLApiError(
          'The ISL service is starting or restarting. Wait a moment and retry.',
          response.status
        );
      }

      if (response.status >= 500) {
        throw new ISLApiError(
          `The ISL model could not process this capture (HTTP ${response.status}). Retry the recognition.`,
          response.status
        );
      }

      throw new ISLApiError(message, response.status);
    }

    return body;
  } catch (error) {
    if (externalSignal?.aborted) {
      throw error;
    }
    if (timedOut) {
      throw new ISLApiError(
        'The ISL request timed out. The service may be waking up; please retry.'
      );
    }
    if (error instanceof ISLApiError) {
      throw error;
    }
    if (error instanceof TypeError) {
      throw new ISLApiError(
        'Could not reach the ISL API. Check your connection and the API CORS configuration.'
      );
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', abortRequest);
  }
}

function isHealthResponse(value: unknown): value is ISLHealthResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    value.status === 'ok' &&
    'model_loaded' in value &&
    value.model_loaded === true
  );
}

function isRecognitionResult(value: unknown): value is ISLRecognitionResult {
  if (!value || typeof value !== 'object') return false;
  const result = value as Record<string, unknown>;
  if (!Array.isArray(result.top_k) || result.top_k.length === 0) return false;
  const topPredictions = result.top_k as unknown[];
  const firstPrediction = topPredictions[0] as Record<string, unknown> | undefined;
  const validTopPredictions = topPredictions.every((item) => {
    if (!item || typeof item !== 'object') return false;
    const prediction = item as Record<string, unknown>;
    return (
      typeof prediction.class === 'string' &&
      prediction.class.trim().length > 0 &&
      typeof prediction.confidence === 'number' &&
      Number.isFinite(prediction.confidence) &&
      prediction.confidence >= 0 &&
      prediction.confidence <= 1
    );
  });

  return (
    typeof result.prediction === 'string' &&
    result.prediction.trim().length > 0 &&
    typeof result.confidence === 'number' &&
    Number.isFinite(result.confidence) &&
    result.confidence >= 0 &&
    result.confidence <= 1 &&
    validTopPredictions &&
    firstPrediction?.class === result.prediction &&
    firstPrediction.confidence === result.confidence
  );
}

export const islInferenceService = {
  async checkHealth(signal?: AbortSignal): Promise<void> {
    const body = await requestJson(
      '/health',
      { method: 'GET' },
      HEALTH_TIMEOUT_MS,
      signal
    );

    if (!isHealthResponse(body)) {
      throw new ISLApiError('The ISL API is reachable, but its model is not ready.');
    }
  },

  async predictFrames(
    frames: string[],
    signal?: AbortSignal
  ): Promise<ISLRecognitionResult> {
    if (frames.length !== REQUIRED_FRAME_COUNT || frames.some((frame) => !frame)) {
      throw new ISLApiError(`Recognition requires exactly ${REQUIRED_FRAME_COUNT} image frames.`);
    }

    const body = await requestJson(
      '/predict_frames',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ frames }),
      },
      INFERENCE_TIMEOUT_MS,
      signal
    );

    if (!isRecognitionResult(body)) {
      throw new ISLApiError('The ISL API returned an invalid prediction response.');
    }

    return body;
  },
};

export function getISLApiErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'An unexpected ISL API error occurred. Please retry.';
}

export function isISLApiUnavailable(error: unknown): boolean {
  return (
    !(error instanceof ISLApiError) ||
    error.statusCode === undefined ||
    error.statusCode === 502 ||
    error.statusCode === 503 ||
    error.statusCode === 504
  );
}
