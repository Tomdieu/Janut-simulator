import { Scene } from '../types/flow';

/**
 * Safely encodes a scene into a URL-safe Base64 string supporting Unicode
 */
export function encodeSceneToUrl(scene: Scene): string {
  try {
    const jsonStr = JSON.stringify(scene);
    // Use encodeURIComponent to handle non-ASCII/Unicode correctly
    const utf8Bytes = encodeURIComponent(jsonStr).replace(/%([0-9A-F]{2})/g, (_, p1) => {
      return String.fromCharCode(parseInt(p1, 16));
    });
    return btoa(utf8Bytes)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  } catch (err) {
    console.error('Failed to encode scene for sharing', err);
    return '';
  }
}

/**
 * Safely decodes a scene from a URL-safe Base64 string
 */
export function decodeSceneFromUrl(encoded: string): Scene | null {
  try {
    // Restore standard base64 from url-safe variant
    let base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) {
      base64 += '=';
    }
    const binaryStr = atob(base64);
    const jsonStr = decodeURIComponent(
      Array.prototype.map
        .call(binaryStr, (c: string) => {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        })
        .join('')
    );
    const parsed = JSON.parse(jsonStr);
    if (parsed && Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
      return parsed as Scene;
    }
    return null;
  } catch (err) {
    console.warn('Could not decode shared scene from URL:', err);
    return null;
  }
}

/**
 * Generate full shareable URL with optional step index
 */
export function getShareableUrl(scene: Scene, stepIndex?: number): string {
  const encoded = encodeSceneToUrl(scene);
  const origin = window.location.origin;
  const pathname = window.location.pathname;
  let url = `${origin}${pathname}?flow=${encoded}`;
  if (typeof stepIndex === 'number' && stepIndex > 0) {
    url += `&step=${stepIndex}`;
  }
  return url;
}

/**
 * Automatically inspects window location (search query or hash) to find a shared simulation
 */
export function parseSharedSceneFromLocation(): { scene: Scene; stepIndex?: number } | null {
  try {
    if (typeof window === 'undefined') return null;

    const searchParams = new URLSearchParams(window.location.search);
    let encoded = searchParams.get('flow') || searchParams.get('scene') || searchParams.get('sim');

    // Also check hash (e.g. #flow=... or #sim=...)
    if (!encoded && window.location.hash) {
      const hashStr = window.location.hash.startsWith('#')
        ? window.location.hash.slice(1)
        : window.location.hash;
      const hashParams = new URLSearchParams(hashStr);
      encoded =
        hashParams.get('flow') ||
        hashParams.get('scene') ||
        hashParams.get('sim') ||
        (hashStr.startsWith('flow=') ? hashStr.slice(5) : null);
    }

    if (encoded) {
      const scene = decodeSceneFromUrl(encoded);
      if (scene) {
        const stepParam =
          searchParams.get('step') ||
          (window.location.hash ? new URLSearchParams(window.location.hash.slice(1)).get('step') : null);
        const stepIndex = stepParam ? parseInt(stepParam, 10) : undefined;
        return {
          scene,
          stepIndex: isNaN(stepIndex as any) ? undefined : stepIndex,
        };
      }
    }
  } catch (err) {
    console.warn('Failed to parse shared scene from location:', err);
  }
  return null;
}
