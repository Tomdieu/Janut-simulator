/**
 * Simulation Video Recorder Engine
 * Renders the flow simulation onto a high-fidelity 1080p canvas and records it via MediaRecorder.
 * Features automated step-by-step playback, flying token animations, glowing edge paths,
 * real-time balance meters, and cinematic HUD.
 */

import { Scene, FlowNode, SimulationStepRecord, TokenPacketData, FlowPoint } from '../types/flow';
import {
  buildEdgeGeometry,
  getSegmentsPointAtProgress,
  type CubicSegment,
} from '../lib/edgeGeometry';

export interface RecordSessionOptions {
  scene: Scene;
  stepRecords: SimulationStepRecord[];
  onProgress?: (currentStep: number, totalSteps: number, elapsedSeconds: number) => void;
  onComplete?: (videoBlob: Blob, videoUrl: string, durationSeconds: number) => void;
  onError?: (err: Error) => void;
}

export class SimulationVideoRecorder {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private animationFrameId: number | null = null;
  private isRecording: boolean = false;
  private audioCtx: AudioContext | null = null;
  private audioDest: MediaStreamAudioDestinationNode | null = null;
  private startTime: number = 0;
  private baseTransform: { scale: number; offsetX: number; offsetY: number } = {
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  };
  private camera = { scale: 1, offsetX: 0, offsetY: 0 };
  private lastFrameTime = 0;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1920;
    this.canvas.height = 1080;
    this.ctx = this.canvas.getContext('2d', { alpha: false })!;
  }

  public isCurrentlyRecording(): boolean {
    return this.isRecording;
  }

  public startRecording(options: RecordSessionOptions): () => void {
    const { scene, stepRecords, onProgress, onComplete, onError } = options;

    if (this.isRecording) {
      this.stop();
    }

    try {
      this.isRecording = true;
      this.recordedChunks = [];
      this.startTime = performance.now();

      // 1. Initialize Audio Context if available
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          this.audioCtx = new AudioContextClass();
          this.audioDest = this.audioCtx.createMediaStreamDestination();
        }
      } catch {
        this.audioCtx = null;
        this.audioDest = null;
      }

      // 2. Setup Canvas Stream & MediaRecorder
      const stream = this.canvas.captureStream(30);
      if (this.audioDest) {
        this.audioDest.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
      }

      // Pick best supported mimeType
      const mimeTypes = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
        'video/mp4',
      ];
      const selectedMime = mimeTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';

      this.mediaRecorder = new MediaRecorder(stream, {
        mimeType: selectedMime || undefined,
        videoBitsPerSecond: 4500000, // 4.5 Mbps for crisp Full HD
      });

      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          this.recordedChunks.push(e.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.recordedChunks, {
          type: selectedMime || 'video/webm',
        });
        const url = URL.createObjectURL(blob);
        const durationSec = Math.max(1, (performance.now() - this.startTime) / 1000);
        this.isRecording = false;
        if (onComplete) {
          onComplete(blob, url, durationSec);
        }
      };

      this.mediaRecorder.start(100);

      // 3. Compute the viewport. Small scenes show as a whole; big scenes get a
      //    camera that follows the active step, like the live canvas does.
      this.baseTransform = this.computeSceneTransform(scene);
      this.camera = this.computeFocusTransform(scene, stepRecords[0] || null);
      this.lastFrameTime = performance.now();

      // 4. Drive the animation loop across steps
      let currentStepIdx = 0;
      let stepStartTime = performance.now();
      const stepDuration = 1800; // 1.8 seconds per step for comfortable reading

      const totalSteps = Math.max(1, stepRecords.length);

      // Play start sound
      this.playSynthChime(523.25, 0.2); // C5

      const renderFrame = (now: number) => {
        if (!this.isRecording) return;

        const elapsedInStep = now - stepStartTime;
        let tokenProgress = Math.min(1, elapsedInStep / 1200); // token flies in first 1.2s

        // When step finishes
        if (elapsedInStep >= stepDuration) {
          if (currentStepIdx < totalSteps - 1) {
            currentStepIdx++;
            stepStartTime = now;
            tokenProgress = 0;

            // Step chime
            const isLast = currentStepIdx === totalSteps - 1;
            this.playSynthChime(isLast ? 880 : 587.33, isLast ? 0.5 : 0.2, isLast);

            if (onProgress) {
              const elapsedSec = (now - this.startTime) / 1000;
              onProgress(currentStepIdx, totalSteps, elapsedSec);
            }
          } else {
            // Final hold for 1.4s then finish recording
            if (elapsedInStep >= stepDuration + 1400) {
              this.stop();
              return;
            }
          }
        }

        const currentStep = stepRecords[currentStepIdx] || null;
        const totalElapsedSec = (now - this.startTime) / 1000;

        // Move the camera toward the active step, then render the scene
        this.updateCamera(scene, currentStep, now);
        this.drawSceneFrame(scene, currentStep, currentStepIdx, totalSteps, tokenProgress, totalElapsedSec, {
          scale: this.camera.scale,
          offsetX: this.camera.offsetX,
          offsetY: this.camera.offsetY,
        });

        this.animationFrameId = requestAnimationFrame(renderFrame);
      };

      this.animationFrameId = requestAnimationFrame(renderFrame);
    } catch (err: any) {
      this.isRecording = false;
      if (onError) onError(err);
    }

    return () => this.stop();
  }

  public stop(): void {
    if (!this.isRecording && !this.mediaRecorder) return;
    this.isRecording = false;

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch {
        // ignore
      }
    }

    if (this.audioCtx) {
      try {
        this.audioCtx.close();
      } catch {
        // ignore
      }
      this.audioCtx = null;
    }
  }

  private playSynthChime(frequency: number, duration: number, isMajorChord: boolean = false): void {
    if (!this.audioCtx || !this.audioDest) return;
    try {
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, now);

      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.audioDest);

      osc.start(now);
      osc.stop(now + duration);

      if (isMajorChord) {
        const osc2 = this.audioCtx.createOscillator();
        const gain2 = this.audioCtx.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(frequency * 1.25, now + 0.05); // Major 3rd
        gain2.gain.setValueAtTime(0.07, now + 0.05);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.2);
        osc2.connect(gain2);
        gain2.connect(this.audioDest);
        osc2.start(now + 0.05);
        osc2.stop(now + duration + 0.2);
      }
    } catch {
      // Audio synthesis optional
    }
  }

  private computeSceneTransform(scene: Scene): { scale: number; offsetX: number; offsetY: number } {
    if (scene.nodes.length === 0) {
      return { scale: 1, offsetX: 100, offsetY: 100 };
    }

    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;

    scene.nodes.forEach((n) => {
      minX = Math.min(minX, n.position.x);
      minY = Math.min(minY, n.position.y);
      maxX = Math.max(maxX, n.position.x + 240);
      maxY = Math.max(maxY, n.position.y + 160);
    });

    const contentWidth = Math.max(300, maxX - minX + 160);
    const contentHeight = Math.max(300, maxY - minY + 260);

    const availableWidth = 1920 - 160;
    const availableHeight = 1080 - 240; // leave room for top HUD and bottom step bar

    const scale = Math.min(1.4, Math.max(0.2, Math.min(availableWidth / contentWidth, availableHeight / contentHeight)));

    const offsetX = (1920 - contentWidth * scale) / 2 - minX * scale + 80 * scale;
    const offsetY = (1080 - contentHeight * scale) / 2 - minY * scale + 100 * scale;

    return { scale, offsetX, offsetY };
  }

  private getStepNodeIds(step: SimulationStepRecord | null): Set<string> {
    const parallelVisits = step?.parallelSteps || [];
    if (parallelVisits.length > 1) {
      return new Set(parallelVisits.map((visit) => visit.nodeId));
    }
    return new Set(step?.nodeId ? [step.nodeId] : []);
  }

  /**
   * Camera view for one step: the active node, its direct neighbours, and the
   * incoming token are kept in frame. Uses the full-scene view when everything
   * already fits, so small scenes look the same as before.
   */
  private computeFocusTransform(
    scene: Scene,
    step: SimulationStepRecord | null
  ): { scale: number; offsetX: number; offsetY: number } {
    const base = this.baseTransform;
    if (base.scale >= 0.85) return base;

    const activeIds = this.getStepNodeIds(step);
    if (activeIds.size === 0) return base;

    const relatedIds = new Set<string>(activeIds);
    scene.edges.forEach((edge) => {
      if (activeIds.has(edge.sourceNodeId) || activeIds.has(edge.targetNodeId)) {
        relatedIds.add(edge.sourceNodeId);
        relatedIds.add(edge.targetNodeId);
      }
    });

    const region = scene.nodes.filter((n) => relatedIds.has(n.id));
    if (region.length === 0) return base;

    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    region.forEach((n) => {
      minX = Math.min(minX, n.position.x);
      minY = Math.min(minY, n.position.y);
      maxX = Math.max(maxX, n.position.x + 240);
      maxY = Math.max(maxY, n.position.y + 160);
    });

    const pad = 90;
    const regionWidth = Math.max(320, maxX - minX + pad * 2);
    const regionHeight = Math.max(240, maxY - minY + pad * 2);

    // Safe area: below the top HUD and above the bottom step banner.
    const safeTop = 92;
    const safeBottom = 1080 - 150;

    const scale = Math.min(
      1.2,
      Math.max(0.35, Math.min(1920 / regionWidth, (safeBottom - safeTop) / regionHeight))
    );

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    return {
      scale,
      offsetX: 1920 / 2 - centerX * scale,
      offsetY: (safeTop + safeBottom) / 2 - centerY * scale,
    };
  }

  /** Eases the camera toward the active step, so the view pans and zooms smoothly. */
  private updateCamera(scene: Scene, step: SimulationStepRecord | null, now: number): void {
    const target = this.computeFocusTransform(scene, step);
    const dt = Math.max(0, Math.min(100, now - this.lastFrameTime));
    this.lastFrameTime = now;
    const k = 1 - Math.exp(-dt / 160);

    this.camera.scale += (target.scale - this.camera.scale) * k;
    this.camera.offsetX += (target.offsetX - this.camera.offsetX) * k;
    this.camera.offsetY += (target.offsetY - this.camera.offsetY) * k;

    if (Math.abs(this.camera.scale - target.scale) < 0.0005) this.camera.scale = target.scale;
    if (Math.abs(this.camera.offsetX - target.offsetX) < 0.05) this.camera.offsetX = target.offsetX;
    if (Math.abs(this.camera.offsetY - target.offsetY) < 0.05) this.camera.offsetY = target.offsetY;
  }

  private drawSceneFrame(
    scene: Scene,
    currentStep: SimulationStepRecord | null,
    stepIdx: number,
    totalSteps: number,
    tokenProgress: number,
    totalElapsedSec: number,
    transform: { scale: number; offsetX: number; offsetY: number }
  ): void {
    const ctx = this.ctx;
    const { scale, offsetX, offsetY } = transform;

    // 1. Light Canvas Background
    ctx.fillStyle = '#f8f8f9';
    ctx.fillRect(0, 0, 1920, 1080);

    // 2. Subtle Dot Grid
    ctx.save();
    ctx.fillStyle = '#c9c9cf';
    ctx.globalAlpha = 0.9;
    const gridSize = 32 * scale;
    const startX = (offsetX % gridSize) - gridSize;
    const startY = (offsetY % gridSize) - gridSize;
    for (let x = startX; x < 1920 + gridSize; x += gridSize) {
      for (let y = startY; y < 1080 + gridSize; y += gridSize) {
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 3. Draw Swimlanes if present
    if (scene.swimlanes && scene.swimlanes.length > 0) {
      scene.swimlanes.forEach((lane) => {
        const laneY = lane.y * scale + offsetY;
        const laneHeight = lane.height * scale;

        ctx.save();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillRect(0, laneY, 1920, laneHeight);

        ctx.strokeStyle = '#e7e7e8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, laneY);
        ctx.lineTo(1920, laneY);
        ctx.moveTo(0, laneY + laneHeight);
        ctx.lineTo(1920, laneY + laneHeight);
        ctx.stroke();

        // Lane label
        ctx.fillStyle = '#66666e';
        ctx.globalAlpha = 0.95;
        ctx.font = '500 15px "Geist", sans-serif';
        ctx.fillText(`${lane.name} · ${lane.role}`, 40, laneY + 28);
        ctx.restore();
      });
    }

    // 4. Draw Edges
    const parallelVisits = currentStep?.parallelSteps || [];
    const arrivalTokens = currentStep?.arrivalTokens || [];
    const activeTokenItems: TokenPacketData[] = arrivalTokens.length > 1
      ? arrivalTokens
      : parallelVisits.length > 1
      ? parallelVisits
          .map((visit) => visit.token)
          .filter((token): token is TokenPacketData => Boolean(token))
      : currentStep?.token
      ? [currentStep.token]
      : [];
    const activeEdgeIds = new Set<string>();
    activeTokenItems.forEach((token) => {
      if (token.edgeId) activeEdgeIds.add(token.edgeId);
    });
    if (activeEdgeIds.size === 0 && currentStep?.edgeTraversedId) {
      activeEdgeIds.add(currentStep.edgeTraversedId);
    }

    const activeEdgePaths: Record<string, CubicSegment[]> = {};
    const mapPoint = (point: FlowPoint): FlowPoint => ({
      x: point.x * scale + offsetX,
      y: point.y * scale + offsetY,
    });
    const mapSegment = (segment: CubicSegment): CubicSegment => ({
      p0: mapPoint(segment.p0),
      p1: mapPoint(segment.p1),
      p2: mapPoint(segment.p2),
      p3: mapPoint(segment.p3),
    });

    for (const edge of scene.edges) {
      const sourceNode = scene.nodes.find((n) => n.id === edge.sourceNodeId);
      const targetNode = scene.nodes.find((n) => n.id === edge.targetNodeId);
      if (!sourceNode || !targetNode) continue;

      const geometry = buildEdgeGeometry(edge, sourceNode, targetNode);
      const segments = geometry.segments.map(mapSegment);
      if (segments.length === 0) continue;

      const sPos = mapPoint(geometry.source);
      const isLoop = edge.isLoopBack || geometry.target.x < geometry.source.x;
      const isActive = activeEdgeIds.has(edge.id);

      if (isActive) {
        activeEdgePaths[edge.id] = segments;
      }

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(segments[0].p0.x, segments[0].p0.y);
      segments.forEach((segment) => {
        ctx.bezierCurveTo(
          segment.p1.x,
          segment.p1.y,
          segment.p2.x,
          segment.p2.y,
          segment.p3.x,
          segment.p3.y
        );
      });

      if (isActive) {
        ctx.strokeStyle = '#0b6cf0';
        ctx.lineWidth = 3.5 * scale;
        ctx.shadowBlur = 0;
        ctx.setLineDash([12 * scale, 6 * scale]);
        ctx.lineDashOffset = -totalElapsedSec * 40;
      } else {
        ctx.strokeStyle = isLoop ? '#9a5b00' : '#71717a';
        ctx.lineWidth = 1.75 * scale;
        ctx.shadowBlur = 0;
        ctx.setLineDash([]);
      }
      ctx.stroke();

      const edgeColor = isActive ? '#0b6cf0' : isLoop ? '#9a5b00' : '#71717a';

      // Source marker
      ctx.fillStyle = edgeColor;
      ctx.beginPath();
      ctx.arc(sPos.x, sPos.y, 2.5 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Edge Arrow Head at the target end
      const lastSegment = segments[segments.length - 1];
      this.drawArrowHead(ctx, lastSegment.p2, lastSegment.p3, edgeColor, scale);

      // Edge Label Badge
      if (edge.label) {
        const labelPoint = mapPoint(geometry.labelPoint);
        const midX = labelPoint.x;
        const midY = labelPoint.y;

        ctx.font = `500 ${Math.max(10, 12 * scale)}px "Geist Mono", monospace`;
        const textWidth = ctx.measureText(edge.label).width;

        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = isActive ? '#0b6cf0' : '#e7e7e8';
        ctx.lineWidth = 1;
        this.roundRect(ctx, midX - textWidth / 2 - 6, midY - 9, textWidth + 12, 18, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isActive ? '#0b6cf0' : '#52525b';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(edge.label, midX, midY);
      }
      ctx.restore();
    }

    // 5. Draw Flying Tokens along active connector paths (several at once for a parallel step)
    activeTokenItems.forEach((token) => {
      const activePath =
        (token.edgeId && activeEdgePaths[token.edgeId]) ||
        (currentStep?.edgeTraversedId ? activeEdgePaths[currentStep.edgeTraversedId] : undefined);
      if (!activePath) return;

      const pt = getSegmentsPointAtProgress(activePath, tokenProgress);

      ctx.save();
      // Soft halo
      const glowGrad = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, 20 * scale);
      glowGrad.addColorStop(0, 'rgba(11, 108, 240, 0.22)');
      glowGrad.addColorStop(1, 'rgba(11, 108, 240, 0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 20 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Core particle
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0b6cf0';
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 6 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Token Value Pill Badge
      const tokenText = token.amount !== undefined
        ? `$${token.amount.toFixed(2)}`
        : token.label || 'TOKEN';

      ctx.font = `500 ${Math.max(11, 13 * scale)}px "Geist Mono", monospace`;
      const badgeW = ctx.measureText(tokenText).width + 16;
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 1;
      this.roundRect(ctx, pt.x - badgeW / 2, pt.y - 30 * scale, badgeW, 20 * scale, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tokenText, pt.x, pt.y - 20 * scale);
      ctx.restore();
    });

    // 6. Draw Nodes
    const activeNodeIds = this.getStepNodeIds(currentStep);
    const liveEntities = currentStep?.entitySnapshot || {};

    scene.nodes.forEach((node) => {
      const nx = node.position.x * scale + offsetX;
      const ny = node.position.y * scale + offsetY;
      const nw = 230 * scale;
      const nh = 140 * scale;
      const isActive = activeNodeIds.has(node.id);

      this.drawNodeCard(ctx, node, nx, ny, nw, nh, isActive, liveEntities[node.id], scale);
    });

    // 7. Top Cinematic HUD Header
    this.drawCinematicHeader(ctx, scene, totalElapsedSec, stepIdx, totalSteps);

    // 8. Bottom Floating Step Banner HUD
    if (currentStep) {
      this.drawStepHUD(ctx, currentStep, stepIdx, totalSteps, scale);
    }
  }

  private drawNodeCard(
    ctx: CanvasRenderingContext2D,
    node: FlowNode,
    x: number,
    y: number,
    w: number,
    h: number,
    isActive: boolean,
    liveState: Record<string, any> | undefined,
    scale: number
  ): void {
    ctx.save();

    // Active ring
    if (isActive) {
      ctx.strokeStyle = '#0b6cf0';
      ctx.lineWidth = 3;
      ctx.shadowColor = 'rgba(11, 108, 240, 0.25)';
      ctx.shadowBlur = 16;
      this.roundRect(ctx, x - 5, y - 5, w + 10, h + 10, 13);
      ctx.stroke();
    }

    // Card body
    ctx.shadowBlur = 10;
    ctx.shadowColor = 'rgba(0,0,0,0.08)';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = isActive ? '#0b6cf0' : '#e7e7e8';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Header stripe
    const headerH = 34 * scale;
    ctx.fillStyle = '#f4f4f5';
    this.roundRectTop(ctx, x, y, w, headerH, 10);
    ctx.fill();

    // Header divider
    ctx.strokeStyle = '#e7e7e8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 1, y + headerH);
    ctx.lineTo(x + w - 1, y + headerH);
    ctx.stroke();

    // Node title in header
    ctx.fillStyle = '#18181b';
    ctx.font = `500 ${Math.max(11, 13 * scale)}px "Geist", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const truncatedTitle = this.truncateText(ctx, node.title, w - 24 * scale);
    ctx.fillText(truncatedTitle, x + 12 * scale, y + headerH / 2);

    // Body: badge type
    const badgeText = this.getNodeBadgeText(node);
    const tone = this.getNodeToneColor(node);
    ctx.font = `500 ${Math.max(9, 10 * scale)}px "Geist Mono", monospace`;
    ctx.fillStyle = tone;
    ctx.fillText(badgeText.toUpperCase(), x + 12 * scale, y + headerH + 16 * scale);

    // Body: description
    if (node.description) {
      ctx.fillStyle = '#66666e';
      ctx.font = `${Math.max(9, 11 * scale)}px "Geist", sans-serif`;
      const desc = this.truncateText(ctx, node.description, w - 24 * scale);
      ctx.fillText(desc, x + 12 * scale, y + headerH + 34 * scale);
    }

    // Body: live state, operations, or value
    const currentState = liveState || (node as any).state;
    const ops = (node as any).assignments as Array<{ target: string; expression: string }> | undefined;
    if (currentState && currentState.balance !== undefined) {
      const cur = typeof currentState.currency === 'string' ? currentState.currency : '';
      const unit = !cur && typeof currentState.unit === 'string' ? ` ${currentState.unit}` : '';
      const numVal = Number(currentState.balance);
      const balStr = `${cur}${cur === '$' ? numVal.toFixed(2) : numVal}${unit}`;
      ctx.font = `600 ${Math.max(10, 12 * scale)}px "Geist Mono", monospace`;
      ctx.fillStyle = '#18181b';
      ctx.fillText(balStr, x + 12 * scale, y + h - 16 * scale);

      if (currentState.status) {
        ctx.font = `400 ${Math.max(9, 10 * scale)}px "Geist Mono", monospace`;
        ctx.fillStyle = '#9a9aa2';
        ctx.textAlign = 'right';
        ctx.fillText(currentState.status, x + w - 12 * scale, y + h - 16 * scale);
      }
    } else if (currentState && (node.type === 'data_store' || node.type === 'entity')) {
      const firstEntry = Object.entries(currentState).find(
        ([k, v]) =>
          !['currency', 'unit', 'metadata', 'goal'].includes(k) &&
          (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean')
      );
      if (firstEntry) {
        ctx.font = `600 ${Math.max(10, 11 * scale)}px "Geist Mono", monospace`;
        ctx.fillStyle = '#18181b';
        ctx.fillText(`${firstEntry[0]}: ${String(firstEntry[1])}`, x + 12 * scale, y + h - 16 * scale);
      }
    } else if (node.type === 'http_request') {
      const request = (node as any).request || {};
      const line = `${request.method || 'GET'} ${request.url || 'no url'}${request.mock?.enabled ? ' · mock' : ''}`;
      ctx.font = `600 ${Math.max(9, 10.5 * scale)}px "Geist Mono", monospace`;
      ctx.fillStyle = '#0369a1';
      ctx.fillText(this.truncateText(ctx, line, w - 24 * scale), x + 12 * scale, y + h - 16 * scale);
    } else if ((node.type === 'process' || node.type === 'action') && ops && ops.length > 0) {
      const firstOp = `${ops[0].target || '?'} = ${ops[0].expression || '?'}`;
      const suffix = ops.length > 1 ? ` (+${ops.length - 1})` : '';
      ctx.font = `600 ${Math.max(9, 10.5 * scale)}px "Geist Mono", monospace`;
      ctx.fillStyle = '#18181b';
      ctx.fillText((firstOp + suffix).slice(0, 26), x + 12 * scale, y + h - 16 * scale);
    } else if ((node as any).valueAmount !== undefined) {
      const cur = typeof (node as any).currency === 'string' ? (node as any).currency : '';
      const unit = !cur && node.unit ? ` ${node.unit}` : '';
      const valStr = `${cur}${(node as any).valueAmount}${unit}`;
      ctx.font = `600 ${Math.max(10, 12 * scale)}px "Geist Mono", monospace`;
      ctx.fillStyle = '#18181b';
      ctx.fillText(valStr, x + 12 * scale, y + h - 16 * scale);
    } else if ((node as any).splitPercentageA !== undefined) {
      const splitStr = `${(node as any).splitPercentageA}% / ${(node as any).splitPercentageB}%`;
      ctx.font = `600 ${Math.max(10, 12 * scale)}px "Geist Mono", monospace`;
      ctx.fillStyle = '#9a5b00';
      ctx.fillText(splitStr, x + 12 * scale, y + h - 16 * scale);
    }

    ctx.restore();
  }

  private drawCinematicHeader(
    ctx: CanvasRenderingContext2D,
    scene: Scene,
    elapsedSec: number,
    stepIdx: number,
    totalSteps: number
  ): void {
    ctx.save();

    // Top bar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fillRect(0, 0, 1920, 64);
    ctx.strokeStyle = '#e7e7e8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 64);
    ctx.lineTo(1920, 64);
    ctx.stroke();

    // Left logo & title (same icon as the landing page header)
    ctx.fillStyle = '#18181b';
    this.roundRect(ctx, 32, 20, 24, 24, 6);
    ctx.fill();
    const logoX = 32;
    const logoY = 20;
    const logoScale = 2;
    ctx.fillStyle = '#ffffff';
    this.roundRect(ctx, logoX + 1 * logoScale, logoY + 1.5 * logoScale, 4 * logoScale, 4 * logoScale, 0.75 * logoScale);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.1 * logoScale;
    ctx.lineJoin = 'round';
    this.roundRect(ctx, logoX + 7 * logoScale, logoY + 1.5 * logoScale, 4 * logoScale, 4 * logoScale, 0.75 * logoScale);
    ctx.stroke();
    this.roundRect(ctx, logoX + 4 * logoScale, logoY + 7 * logoScale, 4 * logoScale, 3.5 * logoScale, 0.75 * logoScale);
    ctx.stroke();

    ctx.fillStyle = '#18181b';
    ctx.font = '600 18px "Geist", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Janut', 68, 32);

    ctx.fillStyle = '#9a9aa2';
    ctx.font = '400 16px "Geist", sans-serif';
    ctx.fillText(`/ ${scene.title}`, 128, 32);

    // Right: recording badge with blinking dot
    const isBlink = Math.floor(elapsedSec * 2) % 2 === 0;
    ctx.fillStyle = isBlink ? '#c8251a' : '#f0b4af';
    ctx.beginPath();
    ctx.arc(1690, 32, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c8251a';
    ctx.font = '500 14px "Geist Mono", monospace';
    ctx.fillText('REC', 1704, 32);

    const m = Math.floor(elapsedSec / 60).toString().padStart(2, '0');
    const s = Math.floor(elapsedSec % 60).toString().padStart(2, '0');
    ctx.fillStyle = '#18181b';
    ctx.fillText(`${m}:${s}`, 1738, 32);

    // Step counter
    ctx.fillStyle = '#66666e';
    ctx.font = '400 14px "Geist Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`Step ${stepIdx + 1} / ${totalSteps}`, 1888, 32);

    ctx.restore();
  }

  private drawStepHUD(
    ctx: CanvasRenderingContext2D,
    step: SimulationStepRecord,
    stepIdx: number,
    totalSteps: number,
    scale: number
  ): void {
    ctx.save();

    const hudW = 1000;
    const hudH = 74;
    const hudX = (1920 - hudW) / 2;
    const hudY = 1080 - hudH - 24;

    // Card backdrop
    ctx.shadowColor = 'rgba(0,0,0,0.10)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#e7e7e8';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, hudX, hudY, hudW, hudH, 10);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Step number pill
    ctx.fillStyle = '#18181b';
    this.roundRect(ctx, hudX + 16, hudY + 16, 75, 42, 6);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '500 13px "Geist Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`STEP ${stepIdx + 1}`, hudX + 53, hudY + 37);

    // Step summary
    ctx.textAlign = 'left';
    ctx.font = '500 17px "Geist", sans-serif';
    ctx.fillStyle = '#18181b';
    ctx.fillText(this.truncateText(ctx, step.summary, hudW - 260), hudX + 105, hudY + 28);

    // Step detail
    ctx.font = '400 13px "Geist", sans-serif';
    ctx.fillStyle = '#66666e';
    ctx.fillText(this.truncateText(ctx, step.detail, hudW - 260), hudX + 105, hudY + 52);

    // Right: delta badge
    const deltaText = step.mutations?.[0]?.deltaText;
    if (deltaText) {
      ctx.font = '500 14px "Geist Mono", monospace';
      const deltaW = ctx.measureText(deltaText).width + 24;
      ctx.fillStyle = '#e8f6ef';
      ctx.strokeStyle = '#b7e2cc';
      ctx.lineWidth = 1;
      this.roundRect(ctx, hudX + hudW - deltaW - 20, hudY + 22, deltaW, 30, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f7b4c';
      ctx.textAlign = 'center';
      ctx.fillText(deltaText, hudX + hudW - deltaW / 2 - 20, hudY + 37);
    }

    ctx.restore();
  }

  private drawArrowHead(
    ctx: CanvasRenderingContext2D,
    from: { x: number; y: number },
    to: { x: number; y: number },
    color: string,
    scale: number
  ): void {
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const arrowLen = 15 * scale;
    const halfWidth = 6.8 * scale;
    const notchLen = 11.8 * scale;
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const px = -uy;
    const py = ux;

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(to.x, to.y);
    ctx.lineTo(to.x - arrowLen * ux + px * halfWidth, to.y - arrowLen * uy + py * halfWidth);
    ctx.lineTo(to.x - notchLen * ux, to.y - notchLen * uy);
    ctx.lineTo(to.x - arrowLen * ux - px * halfWidth, to.y - arrowLen * uy - py * halfWidth);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private evalCubicBezier(
    p0: { x: number; y: number },
    p1: { x: number; y: number },
    p2: { x: number; y: number },
    p3: { x: number; y: number },
    t: number
  ): { x: number; y: number } {
    const mt = 1 - t;
    const mt2 = mt * mt;
    const mt3 = mt2 * mt;
    const t2 = t * t;
    const t3 = t2 * t;

    const x = mt3 * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t3 * p3.x;
    const y = mt3 * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t3 * p3.y;
    return { x, y };
  }

  private roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  private roundRectTop(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  private truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let t = text;
    while (t.length > 3 && ctx.measureText(t + '...').width > maxWidth) {
      t = t.slice(0, -1);
    }
    return t + '...';
  }

  private getNodeToneColor(node: FlowNode): string {
    switch (node.type) {
      case 'start_end':
        return (node as any).subType === 'start' ? '#0f7b4c' : '#c8251a';
      case 'decision':
      case 'condition':
        return '#9a5b00';
      case 'data_store':
      case 'entity':
        return '#0e7490';
      case 'loop':
        return '#7c3aed';
      case 'input_output':
        return '#4338ca';
      case 'http_request':
        return '#0369a1';
      case 'fork_join':
        return '#0f766e';
      case 'actor':
        return '#66666e';
      default:
        return '#0b6cf0';
    }
  }

  private getNodeBadgeText(node: FlowNode): string {
    switch (node.type) {
      case 'start_end':
        return (node as any).subType === 'start' ? 'Start' : 'End';
      case 'decision':
      case 'condition':
        return 'Decision';
      case 'data_store':
      case 'entity':
        return 'Data store';
      case 'loop':
        return 'Loop';
      case 'input_output':
        return 'Input / Output';
      case 'http_request':
        return 'HTTP request';
      case 'fork_join':
        return 'Fork / Join';
      case 'actor':
        return 'Actor';
      default:
        return 'Process';
    }
  }
}
