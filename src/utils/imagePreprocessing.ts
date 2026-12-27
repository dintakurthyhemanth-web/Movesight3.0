export interface ImageQualityMetrics {
  meanLuminance: number;
  contrastStdDev: number;
  edgeEnergy: number;
  isLikelyBlankOrDark: boolean;
  isLowContrast: boolean;
  isSoftFocus: boolean;
}

export interface PreprocessedSignImage {
  processedDataUrl: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  metrics: ImageQualityMetrics;
  appliedEnhancements: string[];
  qualityWarning: string | null;
}

/**
 * Computes aspect-preserving resize dimensions capped at maxEdge pixels.
 */
export function computeResizeDimensions(
  width: number,
  height: number,
  maxEdge = 1600
): { width: number; height: number; resized: boolean } {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return { width: 1, height: 1, resized: false };
  }
  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { width: Math.round(width), height: Math.round(height), resized: false };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    resized: true,
  };
}

/**
 * Evaluates brightness, contrast spread, and local gradient sharpness on an RGBA buffer.
 * Pure deterministic function so it can be unit-tested in Node without DOM APIs.
 */
export function analyzeRgbaImageMetrics(
  data: Uint8ClampedArray,
  width: number,
  height: number
): ImageQualityMetrics {
  const pixelCount = Math.min(width * height, Math.floor(data.length / 4));
  if (pixelCount <= 0) {
    return {
      meanLuminance: 0,
      contrastStdDev: 0,
      edgeEnergy: 0,
      isLikelyBlankOrDark: true,
      isLowContrast: true,
      isSoftFocus: true,
    };
  }

  let sumLum = 0;
  let sumLumSq = 0;
  let edgeSum = 0;
  let edgeSamples = 0;

  // Stride pixels on large canvases for fast sub-millisecond evaluation on mobile devices
  const stride = pixelCount > 250_000 ? 4 : 1;
  let sampled = 0;

  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      sumLum += lum;
      sumLumSq += lum * lum;
      sampled += 1;

      if (x + stride < width && y + stride < height) {
        const rightIdx = (y * width + (x + stride)) * 4;
        const downIdx = ((y + stride) * width + x) * 4;
        const rightLum =
          0.299 * data[rightIdx] + 0.587 * data[rightIdx + 1] + 0.114 * data[rightIdx + 2];
        const downLum =
          0.299 * data[downIdx] + 0.587 * data[downIdx + 1] + 0.114 * data[downIdx + 2];
        edgeSum += Math.abs(lum - rightLum) + Math.abs(lum - downLum);
        edgeSamples += 1;
      }
    }
  }

  const meanLuminance = sampled > 0 ? sumLum / sampled : 0;
  const variance = sampled > 0 ? Math.max(0, sumLumSq / sampled - meanLuminance * meanLuminance) : 0;
  const contrastStdDev = Math.sqrt(variance);
  const edgeEnergy = edgeSamples > 0 ? edgeSum / edgeSamples : 0;

  const isLikelyBlankOrDark = contrastStdDev < 4.5 || meanLuminance < 10 || meanLuminance > 249;
  const isLowContrast = contrastStdDev < 36 || meanLuminance < 68;
  const isSoftFocus = edgeEnergy < 6.5;

  return {
    meanLuminance: Math.round(meanLuminance * 10) / 10,
    contrastStdDev: Math.round(contrastStdDev * 10) / 10,
    edgeEnergy: Math.round(edgeEnergy * 10) / 10,
    isLikelyBlankOrDark,
    isLowContrast,
    isSoftFocus,
  };
}

/**
 * Applies percentile luminance contrast normalization in-place on an RGBA buffer,
 * preserving color hues for safety signs while lifting dim or washed-out text.
 */
export function applyContrastStretchToRgba(data: Uint8ClampedArray): boolean {
  const pixelCount = Math.floor(data.length / 4);
  if (pixelCount <= 0) return false;

  const hist = new Uint32Array(256);
  for (let i = 0; i < pixelCount * 4; i += 4) {
    const lum = Math.min(
      255,
      Math.max(0, Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]))
    );
    hist[lum] += 1;
  }

  const lowTarget = Math.floor(pixelCount * 0.02);
  const highTarget = Math.ceil(pixelCount * 0.98);
  let cumulative = 0;
  let lowBound = 0;
  let highBound = 255;

  for (let v = 0; v < 256; v += 1) {
    cumulative += hist[v];
    if (cumulative >= lowTarget) {
      lowBound = v;
      break;
    }
  }

  cumulative = 0;
  for (let v = 255; v >= 0; v -= 1) {
    cumulative += hist[v];
    if (pixelCount - cumulative <= highTarget) {
      highBound = v;
      break;
    }
  }

  const span = highBound - lowBound;
  if (span < 18 || (lowBound <= 12 && highBound >= 242)) {
    return false;
  }

  const scale = 255 / span;
  for (let i = 0; i < pixelCount * 4; i += 4) {
    data[i] = Math.min(255, Math.max(0, Math.round((data[i] - lowBound) * scale)));
    data[i + 1] = Math.min(255, Math.max(0, Math.round((data[i + 1] - lowBound) * scale)));
    data[i + 2] = Math.min(255, Math.max(0, Math.round((data[i + 2] - lowBound) * scale)));
  }
  return true;
}

/**
 * Browser-side preprocessing pipeline for camera captures and uploaded sign photos:
 * decodes image, caps dimensions at 1600px, inspects luminance/contrast/sharpness,
 * and enhances dim or low-contrast sign boards before OCR.
 */
export async function preprocessSignImageDataUrl(
  dataUrl: string,
  preferredMime: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/jpeg'
): Promise<PreprocessedSignImage> {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) {
    throw new Error('Selected image is empty or unreadable.');
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('This image file could not be decoded. Please try another JPG, PNG, or WebP photo.'));
    el.src = dataUrl;
  });

  const originalWidth = img.naturalWidth || img.width;
  const originalHeight = img.naturalHeight || img.height;
  if (originalWidth < 16 || originalHeight < 16) {
    throw new Error('This image is too small to contain readable sign text. Please capture a clearer photo.');
  }

  const target = computeResizeDimensions(originalWidth, originalHeight, 1600);
  const canvas = document.createElement('canvas');
  canvas.width = target.width;
  canvas.height = target.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      processedDataUrl: dataUrl,
      mimeType: preferredMime,
      width: originalWidth,
      height: originalHeight,
      originalWidth,
      originalHeight,
      metrics: {
        meanLuminance: 128,
        contrastStdDev: 50,
        edgeEnergy: 15,
        isLikelyBlankOrDark: false,
        isLowContrast: false,
        isSoftFocus: false,
      },
      appliedEnhancements: [],
      qualityWarning: null,
    };
  }

  ctx.drawImage(img, 0, 0, target.width, target.height);
  const imageData = ctx.getImageData(0, 0, target.width, target.height);
  const metrics = analyzeRgbaImageMetrics(imageData.data, target.width, target.height);
  const appliedEnhancements: string[] = [];

  if (target.resized) {
    appliedEnhancements.push(`Resized to ${target.width}x${target.height}`);
  }

  let qualityWarning: string | null = null;
  if (metrics.isLikelyBlankOrDark) {
    qualityWarning =
      metrics.meanLuminance < 10
        ? 'This frame looks almost completely dark. Point toward better lighting or retake the photo.'
        : 'This image appears nearly blank or heavily overexposed. You can retake or analyze anyway.';
  } else if (metrics.isLowContrast) {
    const stretched = applyContrastStretchToRgba(imageData.data);
    if (stretched) {
      ctx.putImageData(imageData, 0, 0);
      appliedEnhancements.push('Contrast & brightness normalized');
    }
    if (metrics.isSoftFocus) {
      qualityWarning = 'Image appears dim or slightly soft. Keep the camera steady if text is hard to read.';
    }
  } else if (metrics.isSoftFocus) {
    qualityWarning = 'Fine edges look soft or blurry; MoveSight will reject unreadable signs rather than guess.';
  }

  const outMime: 'image/jpeg' | 'image/png' | 'image/webp' =
    preferredMime === 'image/png' && !target.resized && appliedEnhancements.length === 0
      ? 'image/png'
      : 'image/jpeg';

  const processedDataUrl =
    appliedEnhancements.length > 0 || target.resized
      ? canvas.toDataURL(outMime, 0.92)
      : dataUrl;

  return {
    processedDataUrl,
    mimeType: outMime,
    width: target.width,
    height: target.height,
    originalWidth,
    originalHeight,
    metrics,
    appliedEnhancements,
    qualityWarning,
  };
}
