import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Hand,
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
  ScanFace,
  Video,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { DEMO_GESTURE_SAMPLES } from '@/data/mockData';
import {
  getISLApiErrorMessage,
  isISLApiUnavailable,
  islInferenceService,
  ISLRecognitionResult,
} from '@/services/islInferenceService';
import { SignLanguageCode } from '@/types';

export interface DemoGestureDetection {
  label: string;
  gloss: string;
  text: string;
  confidence: number;
  language: SignLanguageCode;
}

interface CameraPreviewProps {
  signLanguage: SignLanguageCode;
  onDemoGestureDetected?: (gesture: DemoGestureDetection) => void;
  onRecognized?: (result: ISLRecognitionResult) => Promise<void>;
  compact?: boolean;
}

type PermissionState = 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable';
type ApiConnectionState = 'checking' | 'online' | 'offline';
type InferenceState =
  | 'idle'
  | 'recording'
  | 'processing'
  | 'success'
  | 'low-confidence'
  | 'error';

interface CapturedFrame {
  capturedAt: number;
  base64: string;
  sharpness: number;
}

const REQUIRED_FRAME_COUNT = 16;
const FRAME_CAPTURE_INTERVAL_MS = 50;
const MIN_CAPTURE_DURATION_MS = 1_500;
const MAX_CAPTURE_DURATION_MS = 6_000;
const DEFAULT_LOW_CONFIDENCE_THRESHOLD = 0.35;

function measureFrameSharpness(image: ImageData): number {
  const { data, width, height } = image;
  const stride = Math.max(1, Math.floor(Math.max(width, height) / 160));
  const luminance = (x: number, y: number) => {
    const offset = (y * width + x) * 4;
    return data[offset] * 0.299 + data[offset + 1] * 0.587 + data[offset + 2] * 0.114;
  };
  let sum = 0;
  let sumSquares = 0;
  let count = 0;

  for (let y = stride; y < height - stride; y += stride) {
    for (let x = stride; x < width - stride; x += stride) {
      const laplacian =
        luminance(x - stride, y) +
        luminance(x + stride, y) +
        luminance(x, y - stride) +
        luminance(x, y + stride) -
        4 * luminance(x, y);
      sum += laplacian;
      sumSquares += laplacian * laplacian;
      count += 1;
    }
  }

  if (count === 0) return 0;
  const mean = sum / count;
  return sumSquares / count - mean * mean;
}

function selectTemporalFrames(frames: CapturedFrame[]): string[] {
  const firstTime = frames[0].capturedAt;
  const lastTime = frames[frames.length - 1].capturedAt;
  const duration = Math.max(lastTime - firstTime, 1);
  const selectedBase64 = new Set<string>();

  return Array.from({ length: REQUIRED_FRAME_COUNT }, (_, index) => {
    const start = firstTime + (index * duration) / REQUIRED_FRAME_COUNT;
    const end = firstTime + ((index + 1) * duration) / REQUIRED_FRAME_COUNT;
    const target = firstTime + ((index + 0.5) * duration) / REQUIRED_FRAME_COUNT;
    let candidates = frames.filter(
      (frame) =>
        !selectedBase64.has(frame.base64) &&
        frame.capturedAt >= start &&
        (index === REQUIRED_FRAME_COUNT - 1
          ? frame.capturedAt <= end
          : frame.capturedAt < end)
    );

    if (candidates.length === 0) {
      candidates = frames
        .filter((frame) => !selectedBase64.has(frame.base64))
        .sort(
          (left, right) =>
            Math.abs(left.capturedAt - target) - Math.abs(right.capturedAt - target)
        )
        .slice(0, 1);
    }

    const sharpest = candidates.reduce((best, frame) =>
      frame.sharpness > best.sharpness ? frame : best
    );
    selectedBase64.add(sharpest.base64);
    return sharpest.base64;
  });
}

export const CameraPreview: React.FC<CameraPreviewProps> = ({
  signLanguage,
  onDemoGestureDetected,
  onRecognized,
  compact = false,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inferenceControllerRef = useRef<AbortController | null>(null);
  const healthControllerRef = useRef<AbortController | null>(null);
  const recordingIntervalRef = useRef<number | null>(null);
  const recordingStartedAtRef = useRef<number | null>(null);
  const recordedFramesRef = useRef<CapturedFrame[]>([]);
  const frameSetRef = useRef<Set<string>>(new Set());
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const inferenceInFlightRef = useRef(false);
  const lastFramesRef = useRef<string[] | null>(null);
  const recordingActiveRef = useRef(false);
  const mountedRef = useRef(true);
  const onRecognizedRef = useRef(onRecognized);
  onRecognizedRef.current = onRecognized;

  const [permissionState, setPermissionState] = useState<PermissionState>('idle');
  const [cameraMessage, setCameraMessage] = useState('');
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [handDetected, setHandDetected] = useState(false);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [apiConnectionState, setApiConnectionState] = useState<ApiConnectionState>('checking');
  const [apiConnectionMessage, setApiConnectionMessage] = useState('Checking ISL API…');
  const [inferenceState, setInferenceState] = useState<InferenceState>('idle');
  const [inferenceMessage, setInferenceMessage] = useState('');
  const [inferenceError, setInferenceError] = useState('');
  const [captureProgress, setCaptureProgress] = useState(0);
  const [captureDurationMs, setCaptureDurationMs] = useState(0);
  const [lastModelResult, setLastModelResult] = useState<ISLRecognitionResult | null>(null);
  const [lowConfidenceThreshold, setLowConfidenceThreshold] = useState(
    DEFAULT_LOW_CONFIDENCE_THRESHOLD
  );
  const inferenceEnabled = Boolean(onRecognized);

  const checkApiConnection = useCallback(async () => {
    healthControllerRef.current?.abort();
    const controller = new AbortController();
    healthControllerRef.current = controller;
    setApiConnectionState('checking');
    setApiConnectionMessage('Checking ISL API…');

    try {
      await islInferenceService.checkHealth(controller.signal);
      if (mountedRef.current) {
        setApiConnectionState('online');
        setApiConnectionMessage('ISL API online');
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      if (mountedRef.current) {
        setApiConnectionState('offline');
        setApiConnectionMessage(getISLApiErrorMessage(error));
      }
    } finally {
      if (healthControllerRef.current === controller) {
        healthControllerRef.current = null;
      }
    }
  }, []);

  const clearRecordingTimer = () => {
    if (recordingIntervalRef.current !== null) {
      window.clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
  };

  const stopCamera = () => {
    recordingActiveRef.current = false;
    clearRecordingTimer();
    recordingStartedAtRef.current = null;
    inferenceControllerRef.current?.abort();
    inferenceControllerRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setPermissionState('idle');
    setHandDetected(false);
    setInferenceState('idle');
    setCaptureProgress(0);
    setCaptureDurationMs(0);
    if (!inferenceEnabled) setConfidence(null);
  };

  const startCamera = async (deviceId?: string) => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setPermissionState('unavailable');
      setCameraMessage('This browser does not support camera access.');
      return;
    }

    setPermissionState('requesting');
    setCameraMessage('');
    let acquiredStream: MediaStream | null = null;
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }

      acquiredStream = await navigator.mediaDevices.getUserMedia({
        video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'user' },
        audio: false,
      });

      streamRef.current = acquiredStream;
      if (videoRef.current) {
        videoRef.current.srcObject = acquiredStream;
        await videoRef.current.play();
      }

      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = allDevices.filter((d) => d.kind === 'videoinput');
      setDevices(videoInputs);
      if (!selectedDeviceId && videoInputs[0]) {
        setSelectedDeviceId(videoInputs[0].deviceId);
      }

      setPermissionState('active');
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setPermissionState('denied');
        setCameraMessage(
          window.isSecureContext
            ? 'Allow camera access in your browser site settings, then retry.'
            : 'Camera access requires HTTPS or localhost.'
        );
      } else {
        setPermissionState('unavailable');
        setCameraMessage(
          name === 'NotFoundError'
            ? 'No camera was found. Connect a webcam and retry.'
            : 'The camera could not start. Check that it is connected and not being used by another app.'
        );
      }
      if (acquiredStream) {
        acquiredStream.getTracks().forEach((track) => track.stop());
      }
      if (streamRef.current === acquiredStream) {
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    if (inferenceEnabled) void checkApiConnection();

    return () => {
      mountedRef.current = false;
      healthControllerRef.current?.abort();
      inferenceControllerRef.current?.abort();
      if (recordingIntervalRef.current !== null) {
        window.clearInterval(recordingIntervalRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [inferenceEnabled, checkApiConnection]);

  const captureOneFrame = (): boolean => {
    const video = videoRef.current;
    const activeTrack = streamRef.current?.getVideoTracks().find((track) => track.readyState === 'live');
    if (!video || !activeTrack) {
      setInferenceError('The camera stopped producing frames. Start it again and retry.');
      return false;
    }

    try {
      if (
        activeTrack.readyState !== 'live' ||
        video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
        video.videoWidth === 0 ||
        video.videoHeight === 0
      ) {
        throw new Error('The camera is not producing frames yet. Wait for the preview and retry.');
      }

      const width = video.videoWidth;
      const height = video.videoHeight;
      const canvas = captureCanvasRef.current || document.createElement('canvas');
      captureCanvasRef.current = canvas;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) {
        throw new Error('This browser could not prepare camera frames for recognition.');
      }

      context.drawImage(video, 0, 0, width, height);
      const sharpness = measureFrameSharpness(context.getImageData(0, 0, width, height));
      const base64 = canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
      if (!base64) {
        throw new Error('A camera frame could not be encoded. Please retry.');
      }

      if (!frameSetRef.current.has(base64)) {
        frameSetRef.current.add(base64);
        recordedFramesRef.current.push({
          capturedAt: performance.now(),
          base64,
          sharpness,
        });
        setCaptureProgress(recordedFramesRef.current.length);
      }
      return true;
    } catch (error) {
      recordingActiveRef.current = false;
      clearRecordingTimer();
      setInferenceError(
        error instanceof Error ? error.message : 'Camera frame capture failed. Please retry.'
      );
      setInferenceState('error');
      return false;
    }
  };

  const sendFramesForRecognition = async (frames: string[]) => {
    if (inferenceInFlightRef.current) return;
    inferenceInFlightRef.current = true;
    const controller = new AbortController();
    inferenceControllerRef.current = controller;
    setInferenceError('');
    setInferenceState('processing');

    let apiRequestStarted = false;
    try {
      apiRequestStarted = true;
      const result = await islInferenceService.predictFrames(frames, controller.signal);
      if (controller.signal.aborted) return;

      setApiConnectionState('online');
      setApiConnectionMessage('ISL API online');
      setHandDetected(true);
      setConfidence(Math.round(result.confidence * 100));
      setLastModelResult(result);
      if (result.confidence < lowConfidenceThreshold) {
        setInferenceMessage(
          `Low-confidence candidate: ${result.prediction}. It was not added to the transcript or history.`
        );
        setInferenceState('low-confidence');
        return;
      }

      setInferenceMessage(`Model prediction: ${result.prediction}`);
      await onRecognizedRef.current?.(result);
      if (!controller.signal.aborted) setInferenceState('success');
    } catch (error) {
      if (controller.signal.aborted) return;
      if (apiRequestStarted) {
        const unavailable = isISLApiUnavailable(error);
        setApiConnectionState(unavailable ? 'offline' : 'online');
        setApiConnectionMessage(
          unavailable ? getISLApiErrorMessage(error) : 'ISL API online'
        );
      }
      setInferenceError(getISLApiErrorMessage(error));
      setInferenceState('error');
    } finally {
      if (inferenceControllerRef.current === controller) {
        inferenceControllerRef.current = null;
      }
      inferenceInFlightRef.current = false;
    }
  };

  const finishSignCapture = () => {
    if (!recordingActiveRef.current) return;

    recordingActiveRef.current = false;
    clearRecordingTimer();
    const startedAt = recordingStartedAtRef.current;
    recordingStartedAtRef.current = null;
    const durationMs = startedAt === null ? 0 : performance.now() - startedAt;
    setCaptureDurationMs(durationMs);
    const frames = [...recordedFramesRef.current];

    if (durationMs < MIN_CAPTURE_DURATION_MS || frames.length < REQUIRED_FRAME_COUNT) {
      lastFramesRef.current = null;
      setInferenceError(
        `Capture a complete sign for at least ${MIN_CAPTURE_DURATION_MS / 1000} seconds and keep it in focus. At least ${REQUIRED_FRAME_COUNT} distinct frames are required.`
      );
      setInferenceState('error');
      return;
    }

    const selectedFrames = selectTemporalFrames(frames);
    lastFramesRef.current = selectedFrames;
    void sendFramesForRecognition(selectedFrames);
  };

  const startSignCapture = () => {
    if (signLanguage !== 'ISL') {
      setInferenceError('This cloud model recognizes ISL only. Select ISL to continue.');
      setInferenceState('error');
      return;
    }
    if (
      permissionState !== 'active' ||
      recordingActiveRef.current ||
      inferenceInFlightRef.current
    ) {
      return;
    }

    recordedFramesRef.current = [];
    frameSetRef.current.clear();
    lastFramesRef.current = null;
    recordingStartedAtRef.current = performance.now();
    recordingActiveRef.current = true;
    setCaptureProgress(0);
    setCaptureDurationMs(0);
    setInferenceError('');
    setInferenceMessage('');
    setLastModelResult(null);
    setInferenceState('recording');

    if (!captureOneFrame()) return;

    recordingIntervalRef.current = window.setInterval(() => {
      const startedAt = recordingStartedAtRef.current;
      if (startedAt === null || !recordingActiveRef.current) return;

      const elapsedMs = performance.now() - startedAt;
      if (Math.round(elapsedMs / 100) !== Math.round(captureDurationMs / 100)) {
        setCaptureDurationMs(elapsedMs);
      }
      if (elapsedMs >= MAX_CAPTURE_DURATION_MS) {
        finishSignCapture();
        return;
      }
      captureOneFrame();
    }, FRAME_CAPTURE_INTERVAL_MS);
  };

  const retryRecognition = () => {
    if (lastFramesRef.current) {
      void sendFramesForRecognition(lastFramesRef.current);
    } else {
      startSignCapture();
    }
  };

  const toggleFullscreen = async () => {
    if (!wrapperRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await wrapperRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  const triggerDemoSample = (sample: (typeof DEMO_GESTURE_SAMPLES)[number]) => {
    setHandDetected(true);
    setConfidence(Math.round(sample.confidence * 100));
    onDemoGestureDetected?.({
      ...sample,
      language: signLanguage,
    });
  };

  return (
    <div ref={wrapperRef} className="sb-card p-5 space-y-4">
      {inferenceEnabled ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/80 dark:bg-blue-950/30 px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-blue-800 dark:text-blue-300">
            <ScanFace className="h-4 w-4 shrink-0" />
            <span>
              ISL CLOUD RECOGNITION — Capture 16 camera frames and send them to the live model. It returns one ISL word-class prediction.
            </span>
          </div>
          <span className="rounded-full bg-white dark:bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-700">
            Hugging Face Space
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/30 px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300">
            <ScanFace className="h-4 w-4 shrink-0" />
            <span>
              DEMO MODE — Live ML inference is not connected. Camera preview is real; trigger sample gestures below to test the {signLanguage} pipeline.
            </span>
          </div>
          <span className="rounded-full bg-white dark:bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-700">
            Demo samples
          </span>
        </div>
      )}

      {/* Camera Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
              permissionState === 'active'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-[#16A34A]'
                : permissionState === 'denied' || permissionState === 'unavailable'
                ? 'bg-red-50 dark:bg-red-950/40 text-[#DC2626]'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                permissionState === 'active'
                  ? 'bg-[#16A34A] animate-pulse'
                  : permissionState === 'denied' || permissionState === 'unavailable'
                  ? 'bg-[#DC2626]'
                  : 'bg-slate-400'
              }`}
            />
            {permissionState === 'active'
              ? 'Camera Active'
              : permissionState === 'requesting'
              ? 'Requesting Access...'
              : permissionState === 'denied'
              ? 'Permission Denied'
              : permissionState === 'unavailable'
              ? 'Camera Unavailable'
              : 'Camera Standby'}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
              handDetected
                ? 'bg-[#2563EB]/10 text-[#2563EB]'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            <Hand className="h-3.5 w-3.5" />
            {handDetected
              ? inferenceEnabled
                ? 'Prediction Received'
                : 'Demo Hand Sample Active'
              : inferenceEnabled
              ? 'Awaiting Capture'
              : 'No Hand Landmark Feed'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {inferenceEnabled && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                apiConnectionState === 'online'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-[#16A34A]'
                  : apiConnectionState === 'offline'
                  ? 'bg-red-50 dark:bg-red-950/40 text-[#DC2626]'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {apiConnectionState === 'online' ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : apiConnectionState === 'offline' ? (
                <WifiOff className="h-3.5 w-3.5" />
              ) : (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              {apiConnectionState === 'online'
                ? 'API Online'
                : apiConnectionState === 'offline'
                ? 'API Unavailable'
                : 'Checking API'}
            </span>
          )}
          {devices.length > 0 && (
            <select
              aria-label="Select camera device"
              value={selectedDeviceId}
              onChange={(e) => {
                setSelectedDeviceId(e.target.value);
                if (permissionState === 'active') {
                  startCamera(e.target.value);
                }
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              {devices.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>
                  {d.label || `Camera ${i + 1}`}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Toggle camera fullscreen"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-[#2563EB]"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Video Viewport */}
      <div
        className={`relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 ${
          compact ? 'aspect-[4/3]' : 'aspect-video'
        }`}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`h-full w-full object-cover ${permissionState === 'active' ? 'block' : 'hidden'}`}
        />

        {/* Framing guide overlay */}
        {permissionState === 'active' && (
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4">
            <div className="flex items-center justify-between">
              <span className="rounded-lg bg-slate-950/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                {inferenceState === 'recording'
                  ? 'Perform one complete sign, then finish the capture.'
                  : 'Keep both hands visible and in focus.'}
              </span>
              {confidence !== null && (
                <span
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold text-white ${
                    lastModelResult && lastModelResult.confidence < lowConfidenceThreshold
                      ? 'bg-amber-600/90'
                      : 'bg-[#16A34A]/90'
                  }`}
                >
                  {inferenceEnabled ? 'Model Confidence' : 'Sample Confidence'}: {confidence}%
                </span>
              )}
            </div>
            <div className="mx-auto h-3/4 w-4/5 rounded-2xl border-2 border-dashed border-cyan-400/50" />
            <div className="text-center text-[11px] text-slate-200 bg-slate-950/65 rounded-lg py-1 px-2 mx-auto">
              {inferenceEnabled
                ? inferenceState === 'recording'
                  ? `Recording ${Math.min(captureDurationMs / 1000, MAX_CAPTURE_DURATION_MS / 1000).toFixed(1)}s / ${MAX_CAPTURE_DURATION_MS / 1000}s`
                  : 'Start capture before signing; finish after the full gesture.'
                : 'Future MediaPipe 21-point hand landmark canvas overlay attaches here'}
            </div>
          </div>
        )}

        {/* Standby / Permission Error / Unavailable States */}
        {permissionState !== 'active' && (
          <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-slate-200">
            {permissionState === 'denied' ? (
              <>
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/20 text-red-400">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <p className="text-sm font-bold text-white">Camera Permission Denied</p>
                <p className="mt-1 max-w-sm text-xs text-slate-400">
                  {cameraMessage || 'Allow camera access in your browser site settings, then retry.'}
                </p>
              </>
            ) : permissionState === 'unavailable' ? (
              <>
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-800 text-slate-300">
                  <CameraOff className="h-6 w-6" />
                </div>
                <p className="text-sm font-bold text-white">Camera Unavailable</p>
                <p className="mt-1 max-w-sm text-xs text-slate-400">
                  {cameraMessage || 'Check that a webcam is connected and available, then retry.'}
                </p>
              </>
            ) : (
              <>
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2563EB]/20 text-blue-400">
                  <Video className="h-6 w-6" />
                </div>
                <p className="text-sm font-bold text-white">
                  Show your hands clearly inside the camera frame.
                </p>
                <p className="mt-1 max-w-sm text-xs text-slate-400">
                  {inferenceEnabled
                    ? 'Start your webcam, then begin recording before performing one complete sign.'
                    : 'Start your webcam to preview framing, or test the interface with sample gesture inputs below.'}
                </p>
              </>
            )}
          </div>
        )}
      </div>

      {/* Camera Action Buttons & Confidence Meter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {permissionState === 'active' ? (
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition-colors"
            >
              <CameraOff className="h-4 w-4" />
              Stop Camera
            </button>
          ) : (
            <button
              type="button"
              onClick={() => startCamera(selectedDeviceId || undefined)}
              disabled={permissionState === 'requesting'}
              className="sb-btn-primary"
            >
              <Camera className="h-4 w-4" />
              {permissionState === 'denied' ? 'Retry Camera' : 'Start Camera'}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{inferenceEnabled ? 'Model confidence:' : 'Confidence Indicator:'}</span>
          <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-[#16A34A] transition-all duration-300"
              style={{ width: `${confidence ?? 0}%` }}
            />
          </div>
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {confidence !== null ? `${confidence}%` : '—'}
          </span>
        </div>
      </div>

      {inferenceEnabled && (
        <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              {apiConnectionState === 'online' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : apiConnectionState === 'checking' ? (
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              ) : (
                <WifiOff className="h-4 w-4 text-red-600" />
              )}
              <span className="text-slate-600 dark:text-slate-300" aria-live="polite">
                {apiConnectionMessage}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void checkApiConnection()}
              disabled={apiConnectionState === 'checking'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Check connection
            </button>
          </div>

          {signLanguage !== 'ISL' ? (
            <p className="rounded-xl bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
              This model recognizes Indian Sign Language (ISL) only. Select ISL to enable camera recognition.
            </p>
          ) : (
            <>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Start recording before one complete sign, then finish the 1.5–6 second clip. The app removes exact duplicate frames, samples 16 in temporal order, and selects the sharpest frame within each time segment. Images keep their aspect ratio; the Space applies its own resize, center crop, color conversion, and normalization.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {inferenceState === 'recording' ? (
                  <button
                    type="button"
                    onClick={finishSignCapture}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition-colors"
                  >
                    <CameraOff className="h-4 w-4" />
                    Finish & Recognize
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startSignCapture}
                    disabled={
                      permissionState !== 'active' ||
                      inferenceState === 'processing'
                    }
                    className="sb-btn-primary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {inferenceState === 'processing' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ScanFace className="h-4 w-4" />
                    )}
                    {inferenceState === 'processing' ? 'Recognizing…' : 'Start Sign Capture'}
                  </button>
                )}
                {inferenceState === 'error' && (
                  <button
                    type="button"
                    onClick={retryRecognition}
                    className="sb-btn-secondary"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Retry
                  </button>
                )}
              </div>
              <div className="min-h-5 text-xs" aria-live="polite">
                {inferenceState === 'recording' && (
                  <span className="text-blue-700 dark:text-blue-300">
                    Recording full gesture: {captureProgress} distinct frames ·{' '}
                    {(captureDurationMs / 1000).toFixed(1)} seconds
                  </span>
                )}
                {inferenceState === 'processing' && (
                  <span className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Waiting for the live ISL model…
                  </span>
                )}
                {inferenceState === 'success' && (
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                    {inferenceMessage}
                  </span>
                )}
                {inferenceState === 'low-confidence' && (
                  <span className="font-semibold text-amber-700 dark:text-amber-300">
                    {inferenceMessage}
                  </span>
                )}
                {inferenceState === 'error' && (
                  <span className="text-red-700 dark:text-red-300">{inferenceError}</span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label
                  htmlFor="isl-low-confidence-threshold"
                  className="font-medium text-slate-600 dark:text-slate-300"
                >
                  Warn below {Math.round(lowConfidenceThreshold * 100)}%
                </label>
                <input
                  id="isl-low-confidence-threshold"
                  type="range"
                  min="0.1"
                  max="0.9"
                  step="0.05"
                  value={lowConfidenceThreshold}
                  onChange={(event) =>
                    setLowConfidenceThreshold(Number(event.target.value))
                  }
                  className="w-28 accent-[#2563EB]"
                />
                <span className="text-slate-500 dark:text-slate-400">
                  Threshold is a user filter, not a measured accuracy guarantee.
                </span>
              </div>
              {lastModelResult && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2">
                  <p className="mb-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {inferenceState === 'low-confidence'
                      ? 'Unconfirmed model candidate'
                      : 'Model top candidates'}
                  </p>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {lastModelResult.top_k.slice(0, 3).map((candidate) => (
                      <li key={candidate.class}>
                        {candidate.class} · {Math.round(candidate.confidence * 100)}%
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {onDemoGestureDetected && !inferenceEnabled && (
        <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
            Demo Mode Sample Gestures (Simulates Model Output)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_GESTURE_SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => triggerDemoSample(sample)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
              >
                {sample.gloss}: “{sample.label}”
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
