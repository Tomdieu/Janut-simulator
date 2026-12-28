import { Scene } from '../types/flow';

/** Query key for the compressed self-contained link. */
export const COMPRESSED_SCENE_PARAM = 'flowz';

/** Scene decoded from a compressed link before the app renders. */
let bootSharedScene: { scene: Scene; stepIndex?: number } | null = null;

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  let base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) base64 += '=';
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function canCompress(): boolean {
  return typeof CompressionStream !== 'undefined' && typeof Response !== 'undefined';
}

/**
 * Compress a scene into a short URL-safe string.
 * The deflate stream makes the link about 3 to 4 times shorter than base64.
 * Returns null when the browser has no CompressionStream.
 */
export async function encodeSceneToCompressedParam(scene: Scene): Promise<string | null> {
  if (!canCompress()) return null;
  try {
    const stream = new CompressionStream('deflate-raw');
    const writer = stream.writable.getWriter();
    const bytes = new TextEncoder().encode(JSON.stringify(scene));
    void (async () => {
      await writer.write(bytes);
      await writer.close();
    })().catch(() => undefined);
    const buffer = await new Response(stream.readable).arrayBuffer();
    return toBase64Url(new Uint8Array(buffer));
  } catch (err) {
    console.warn('Could not compress scene for sharing:', err);
    return null;
  }
}

/** Read a scene back from a compressed link value. */
export async function decodeSceneFromCompressedParam(encoded: string): Promise<Scene | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  try {
    const stream = new DecompressionStream('deflate-raw');
    const writer = stream.writable.getWriter();
    const bytes = fromBase64Url(encoded);
    void (async () => {
      await writer.write(bytes);
      await writer.close();
    })().catch(() => undefined);
    const json = await new Response(stream.readable).text();
    const parsed = JSON.parse(json);
    if (parsed && Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
      return parsed as Scene;
    }
    return null;
  } catch (err) {
    console.warn('Could not decode compressed shared scene:', err);
    return null;
  }
}

/**
 * Safely encodes a scene into a URL-safe Base64 string supporting Unicode.
 * Used as a fallback when compression is not available.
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

function buildUrl(encoded: string, param: string, stepIndex?: number): string {
  const origin = window.location.origin;
  let url = `${origin}/simulator?${param}=${encoded}`;
  if (typeof stepIndex === 'number' && stepIndex > 0) {
    url += `&step=${stepIndex}`;
  }
  return url;
}

/**
 * Generate the shortest self-contained shareable URL.
 * Uses the compressed link when the browser supports it.
 */
export async function getShortShareableUrl(scene: Scene, stepIndex?: number): Promise<string> {
  const compressed = await encodeSceneToCompressedParam(scene);
  if (compressed) return buildUrl(compressed, COMPRESSED_SCENE_PARAM, stepIndex);
  return getShareableUrl(scene, stepIndex);
}

/**
 * Generate full shareable URL with optional step index (uncompressed fallback).
 */
export function getShareableUrl(scene: Scene, stepIndex?: number): string {
  return buildUrl(encodeSceneToUrl(scene), 'flow', stepIndex);
}

/**
 * Decode a compressed share link before the app renders, so the rest of the
 * app can keep reading the shared scene synchronously.
 */
export async function loadSharedSceneFromUrl(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const params = new URLSearchParams(window.location.search);
    const encoded = params.get(COMPRESSED_SCENE_PARAM);
    if (!encoded) return;
    const scene = await decodeSceneFromCompressedParam(encoded);
    if (!scene) return;
    const stepParam = params.get('step');
    const step = stepParam ? parseInt(stepParam, 10) : NaN;
    bootSharedScene = { scene, stepIndex: Number.isNaN(step) ? undefined : step };
  } catch (err) {
    console.warn('Failed to read the shared scene from the URL:', err);
  }
}

/**
 * Automatically inspects window location (search query or hash) to find a shared simulation
 */
export function parseSharedSceneFromLocation(): { scene: Scene; stepIndex?: number } | null {
  if (bootSharedScene) return bootSharedScene;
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
