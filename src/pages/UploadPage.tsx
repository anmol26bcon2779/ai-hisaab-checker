import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  FileEdit,
  Image as ImageIcon,
  Info,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ConfirmedHisaabEntry, ExtractedHisaab } from '../types/hisaab';
import {
  checkAiServiceHealth,
  createEmptyManualExtraction,
  extractHisaabFromImage,
  ExtractionServiceError,
  validateHisaabImageFile,
  type AiServiceStatus,
} from '../services/aiExtractionService';
import { ExtractedValuesTable } from '../components/ExtractedValuesTable';

export interface UploadDraftState {
  imageFile: File | null;
  imagePreviewUrl: string | null;
  extractedData: ExtractedHisaab | null;
  source: 'ai' | 'manual';
  step: 'upload' | 'review';
}

interface UploadPageProps {
  draft: UploadDraftState;
  onUpdateDraft: (updater: (prev: UploadDraftState) => UploadDraftState) => void;
  onCalculate: (entry: ConfirmedHisaabEntry, formulaId: string, source: 'ai' | 'manual') => void;
}

export const UploadPage: React.FC<UploadPageProps> = ({
  draft,
  onUpdateDraft,
  onCalculate,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [aiStatus, setAiStatus] = useState<AiServiceStatus>({
    aiConfigured: true,
    checked: false,
  });
  const [imageZoomed, setImageZoomed] = useState(false);

  useEffect(() => {
    let active = true;
    void checkAiServiceHealth().then((status) => {
      if (active) {
        setAiStatus(status);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const formatBytes = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleSelectFile = (file: File | undefined) => {
    if (!file) return;
    const validationError = validateHisaabImageFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setErrorMessage(null);
    const nextUrl = URL.createObjectURL(file);

    onUpdateDraft((prev) => {
      if (prev.imagePreviewUrl) {
        URL.revokeObjectURL(prev.imagePreviewUrl);
      }
      return {
        imageFile: file,
        imagePreviewUrl: nextUrl,
        extractedData: null,
        source: 'ai',
        step: 'upload',
      };
    });
  };

  const handleRemoveImage = () => {
    setErrorMessage(null);
    setImageZoomed(false);
    onUpdateDraft((prev) => {
      if (prev.imagePreviewUrl) {
        URL.revokeObjectURL(prev.imagePreviewUrl);
      }
      return {
        imageFile: null,
        imagePreviewUrl: null,
        extractedData: null,
        source: 'ai',
        step: 'upload',
      };
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    const droppedFile = event.dataTransfer.files?.[0];
    handleSelectFile(droppedFile);
  };

  const handleAnalyze = async () => {
    if (!draft.imageFile) {
      setErrorMessage('Please upload or capture a photograph of your notebook first.');
      return;
    }

    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const extracted = await extractHisaabFromImage(draft.imageFile);
      onUpdateDraft((prev) => ({
        ...prev,
        extractedData: extracted,
        source: 'ai',
        step: 'review',
      }));
    } catch (err) {
      if (err instanceof ExtractionServiceError) {
        if (err.isConfigurationError) {
          setAiStatus({ aiConfigured: false, checked: true });
        }
        setErrorMessage(err.message);
      } else {
        setErrorMessage(
          'Could not analyze the image. Please try again or enter values manually.'
        );
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleStartManualEntry = () => {
    setErrorMessage(null);
    onUpdateDraft((prev) => ({
      ...prev,
      extractedData: prev.extractedData ?? createEmptyManualExtraction(),
      source: 'manual',
      step: 'review',
    }));
  };

  if (draft.step === 'review' && draft.extractedData) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">
              Verify Daily Hisaab
            </h1>
            <p className="mt-1 text-sm text-zinc-600">
              Confirm the seven account fields below before calculating the expected cash balance.
            </p>
          </div>
          {draft.source === 'manual' && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700">
              <FileEdit className="h-3.5 w-3.5 text-navy-600" />
              Manual Entry Mode
            </span>
          )}
        </div>

        <div
          className={`grid grid-cols-1 gap-6 ${
            draft.imagePreviewUrl ? 'lg:grid-cols-12' : ''
          }`}
        >
          {draft.imagePreviewUrl && (
            <div className="lg:col-span-5">
              <div className="rounded-xl border border-zinc-200 bg-white p-4 lg:sticky lg:top-20">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Notebook Reference
                  </span>
                  <button
                    type="button"
                    onClick={() => setImageZoomed((z) => !z)}
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-ivory-50 px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100"
                  >
                    {imageZoomed ? (
                      <>
                        <ZoomOut className="h-3.5 w-3.5" />
                        <span>Fit</span>
                      </>
                    ) : (
                      <>
                        <ZoomIn className="h-3.5 w-3.5" />
                        <span>Zoom</span>
                      </>
                    )}
                  </button>
                </div>

                <div
                  className={`overflow-auto rounded-lg border border-zinc-200 bg-ivory-50 ${
                    imageZoomed ? 'max-h-[520px]' : 'max-h-[380px]'
                  }`}
                >
                  <img
                    src={draft.imagePreviewUrl}
                    alt="Uploaded handwritten daily hisaab notebook"
                    className={
                      imageZoomed
                        ? 'w-[160%] max-w-none cursor-zoom-out'
                        : 'mx-auto h-auto max-h-[380px] w-full object-contain'
                    }
                    onClick={() => setImageZoomed((z) => !z)}
                  />
                </div>

                {draft.imageFile && (
                  <p className="mt-2 truncate text-xs text-zinc-500">
                    {draft.imageFile.name} ({formatBytes(draft.imageFile.size)})
                  </p>
                )}
              </div>
            </div>
          )}

          <div className={draft.imagePreviewUrl ? 'lg:col-span-7' : ''}>
            <ExtractedValuesTable
              initialData={draft.extractedData}
              source={draft.source}
              onSubmit={(entry, formulaId) =>
                onCalculate(entry, formulaId, draft.source)
              }
              onBack={() =>
                onUpdateDraft((prev) => ({
                  ...prev,
                  step: 'upload',
                }))
              }
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">
          Upload Daily Hisaab
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Upload a clear photograph of your handwritten daily account.
        </p>
      </div>

      {/* Clear notice if AI API key is not configured on the server */}
      {aiStatus.checked && !aiStatus.aiConfigured && (
        <div
          className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900"
          role="status"
        >
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div className="space-y-1">
              <p className="font-medium">AI image extraction requires configuration</p>
              <p className="text-xs leading-relaxed text-amber-800">
                No <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">GEMINI_API_KEY</code> is
                configured on the server. You can still upload your notebook photo for side-by-side
                reference and enter the seven values using Manual Entry.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Hidden inputs for file upload & mobile camera capture */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        className="sr-only"
        onChange={(e) => handleSelectFile(e.target.files?.[0])}
        aria-label="Choose hisaab image from device"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => handleSelectFile(e.target.files?.[0])}
        aria-label="Capture hisaab photo using camera"
      />

      {!draft.imagePreviewUrl ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed bg-white p-6 text-center transition-colors sm:p-10 ${
            isDragging
              ? 'border-navy-600 bg-navy-50/40'
              : 'border-zinc-300 hover:border-zinc-400'
          }`}
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-200 bg-ivory-50 text-navy-600">
            <ImageIcon className="h-6 w-6" />
          </div>

          <h2 className="mt-4 text-base font-semibold text-zinc-900">
            Drop notebook photograph here
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Supports JPG, JPEG, and PNG up to 8 MB. Ensure numbers are well-lit and in focus.
          </p>

          <div className="mt-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
            >
              <Upload className="h-4 w-4" />
              <span>Choose Image</span>
            </button>

            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-600"
            >
              <Camera className="h-4 w-4 text-navy-600" />
              <span>Take Photo</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-zinc-900">
                {draft.imageFile?.name ?? 'Notebook photograph'}
              </p>
              {draft.imageFile && (
                <p className="text-xs text-zinc-500">
                  {formatBytes(draft.imageFile.size)} · Ready for review
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Replace Image</span>
              </button>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={handleRemoveImage}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove</span>
              </button>
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-lg border border-zinc-200 bg-ivory-50">
            <img
              src={draft.imagePreviewUrl}
              alt="Preview of uploaded handwritten hisaab"
              className="mx-auto max-h-[420px] w-full object-contain"
            />
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={handleStartManualEntry}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50"
            >
              <FileEdit className="h-4 w-4 text-zinc-600" />
              <span>Enter Values Manually</span>
            </button>

            <button
              type="button"
              disabled={isAnalyzing || (aiStatus.checked && !aiStatus.aiConfigured)}
              onClick={() => void handleAnalyze()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Reading Notebook...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>
                    {aiStatus.checked && !aiStatus.aiConfigured
                      ? 'Analyze Hisaab (AI Not Configured)'
                      : 'Analyze Hisaab'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
          role="alert"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
            <div className="space-y-2">
              <p className="font-medium">{errorMessage}</p>
              <div className="flex flex-wrap gap-2">
                {draft.imageFile && aiStatus.aiConfigured && (
                  <button
                    type="button"
                    onClick={() => void handleAnalyze()}
                    className="rounded-md border border-red-300 bg-white px-3 py-1 text-xs font-medium text-red-800 hover:bg-red-50"
                  >
                    Retry AI Analysis
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleStartManualEntry}
                  className="rounded-md bg-navy-600 px-3 py-1 text-xs font-medium text-white hover:bg-navy-700"
                >
                  Continue with Manual Entry
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual entry option when no image is uploaded */}
      {!draft.imagePreviewUrl && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-zinc-900">
              Prefer entering numbers directly?
            </p>
            <p className="text-xs text-zinc-500">
              Type the seven notebook fields yourself and run the same verification calculation.
            </p>
          </div>
          <button
            type="button"
            onClick={handleStartManualEntry}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            <FileEdit className="h-4 w-4 text-navy-600" />
            <span>Manual Entry</span>
          </button>
        </div>
      )}
    </div>
  );
};
