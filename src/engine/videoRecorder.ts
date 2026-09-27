/**
 * Simulation Video Recorder Engine
 * Renders the flow simulation onto a high-fidelity 1080p canvas and records it via MediaRecorder.
 * Features automated step-by-step playback, flying token animations, glowing edge paths,
 * real-time balance meters, and cinematic HUD.
 */

import { Scene, FlowNode, FlowEdge, SimulationStepRecord, TokenPacketData } from '../types/flow';
import { getNodePortCoords, calculateBezierPath } from '../components/canvas/FlowEdgeComponent';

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

      // 3. Compute optimal viewport transformation to fit all nodes cleanly
      const transform = this.computeSceneTransform(scene);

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

        // Render scene to canvas
        this.drawSceneFrame(scene, currentStep, currentStepIdx, totalSteps, tokenProgress, totalElapsedSec, transform);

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

    const scale = Math.min(1.4, Math.max(0.65, Math.min(availableWidth / contentWidth, availableHeight / contentHeight)));

    const offsetX = (1920 - contentWidth * scale) / 2 - minX * scale + 80 * scale;
    const offsetY = (1080 - contentHeight * scale) / 2 - minY * scale + 100 * scale;

    return { scale, offsetX, offsetY };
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

    // 1. Dark Slate Canvas Background
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, 1920, 1080);

    // 2. Subtle Dot Grid
    ctx.save();
    ctx.fillStyle = '#1e293b';
    ctx.globalAlpha = 0.5;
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
        ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
        ctx.fillRect(0, laneY, 1920, laneHeight);

        ctx.strokeStyle = 'rgba(51, 65, 85, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, laneY);
        ctx.lineTo(1920, laneY);
        ctx.moveTo(0, laneY + laneHeight);
        ctx.lineTo(1920, laneY + laneHeight);
        ctx.stroke();

        // Lane label pill
        ctx.fillStyle = lane.color;
        ctx.globalAlpha = 0.9;
        ctx.font = 'bold 16px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(lane.name.toUpperCase(), 40, laneY + 28);
        ctx.restore();
      });
    }

    // 4. Draw Edges
    const activeEdgeId = currentStep?.edgeTraversedId;
    interface BezierCoords {
      source: { x: number; y: number };
      p1: { x: number; y: number };
      p2: { x: number; y: number };
      target: { x: number; y: number };
      label?: string;
    }
    let activeEdgeBezier: BezierCoords | null = null;

    for (const edge of scene.edges) {
      const sourceNode = scene.nodes.find((n) => n.id === edge.sourceNodeId);
      const targetNode = scene.nodes.find((n) => n.id === edge.targetNodeId);
      if (!sourceNode || !targetNode) continue;

      const sPosRaw = getNodePortCoords(sourceNode, edge.sourcePort);
      const tPosRaw = getNodePortCoords(targetNode, edge.targetPort);

      const sPos = { x: sPosRaw.x * scale + offsetX, y: sPosRaw.y * scale + offsetY };
      const tPos = { x: tPosRaw.x * scale + offsetX, y: tPosRaw.y * scale + offsetY };

      const isLoop = edge.isLoopBack || tPos.x < sPos.x;
      const isActive = edge.id === activeEdgeId;

      let p1 = { x: 0, y: 0 };
      let p2 = { x: 0, y: 0 };

      if (isLoop) {
        const loopDip = Math.max(sPos.y, tPos.y) + 90 * scale;
        p1 = { x: sPos.x + 80 * scale, y: loopDip };
        p2 = { x: tPos.x - 80 * scale, y: loopDip };
      } else {
        const dx = Math.abs(tPos.x - sPos.x);
        const curvature = Math.max(60 * scale, dx * 0.45);
        p1 = { x: sPos.x + curvature, y: sPos.y };
        p2 = { x: tPos.x - curvature, y: tPos.y };
      }

      if (isActive) {
        activeEdgeBezier = { source: sPos, p1, p2, target: tPos, label: edge.label };
      }

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sPos.x, sPos.y);
      ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, tPos.x, tPos.y);

      if (isActive) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4 * scale;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 14;
        ctx.setLineDash([12 * scale, 6 * scale]);
        ctx.lineDashOffset = -totalElapsedSec * 40;
      } else {
        ctx.strokeStyle = isLoop ? '#f472b6' : '#475569';
        ctx.lineWidth = 2 * scale;
        ctx.shadowBlur = 0;
        ctx.setLineDash([]);
      }
      ctx.stroke();

      // Edge Arrow Head
      this.drawArrowHead(ctx, p2, tPos, isActive ? '#38bdf8' : isLoop ? '#f472b6' : '#64748b', scale);

      // Edge Label Badge
      if (edge.label) {
        const midX = (sPos.x + tPos.x) / 2;
        const midY = isLoop ? Math.max(sPos.y, tPos.y) + 70 * scale : (sPos.y + tPos.y) / 2 - 12 * scale;

        ctx.font = `600 ${Math.max(10, 12 * scale)}px "JetBrains Mono", monospace`;
        const textWidth = ctx.measureText(edge.label).width;

        ctx.fillStyle = isActive ? '#0369a1' : '#0f172a';
        ctx.strokeStyle = isActive ? '#38bdf8' : '#334155';
        ctx.lineWidth = 1;
        this.roundRect(ctx, midX - textWidth / 2 - 6, midY - 9, textWidth + 12, 18, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isActive ? '#f0f9ff' : '#94a3b8';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(edge.label, midX, midY);
      }
      ctx.restore();
    }

    // 5. Draw Flying Token along active bezier curve
    if (activeEdgeBezier && currentStep?.token) {
      const activeBezier = activeEdgeBezier as BezierCoords;
      const t = tokenProgress;
      const pt = this.evalCubicBezier(
        activeBezier.source,
        activeBezier.p1,
        activeBezier.p2,
        activeBezier.target,
        t
      );

      ctx.save();
      // Glowing outer halo
      const glowGrad = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, 22 * scale);
      glowGrad.addColorStop(0, 'rgba(56, 189, 248, 0.9)');
      glowGrad.addColorStop(0.5, 'rgba(14, 165, 233, 0.4)');
      glowGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 22 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Core particle
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 6 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Token Value Pill Badge
      const tokenText = currentStep.token.amount !== undefined
        ? `$${currentStep.token.amount.toFixed(2)}`
        : currentStep.token.label || 'TOKEN';

      ctx.font = `bold ${Math.max(11, 13 * scale)}px "JetBrains Mono", monospace`;
      const badgeW = ctx.measureText(tokenText).width + 16;
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, pt.x - badgeW / 2, pt.y - 30 * scale, badgeW, 20 * scale, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tokenText, pt.x, pt.y - 20 * scale);
      ctx.restore();
    }

    // 6. Draw Nodes
    const activeNodeId = currentStep?.nodeId;
    const liveEntities = currentStep?.entitySnapshot || {};

    scene.nodes.forEach((node) => {
      const nx = node.position.x * scale + offsetX;
      const ny = node.position.y * scale + offsetY;
      const nw = 230 * scale;
      const nh = 140 * scale;
      const isActive = node.id === activeNodeId;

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

    // Active Pulsing Ring
    if (isActive) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 20;
      this.roundRect(ctx, x - 5, y - 5, w + 10, h + 10, 14);
      ctx.stroke();
    }

    // Card Body Background
    ctx.shadowBlur = 8;
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = isActive ? '#0284c7' : '#334155';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Header Stripe
    const headerH = 34 * scale;
    const headerColor = this.getNodeHeaderColor(node.type);
    ctx.fillStyle = headerColor;
    this.roundRectTop(ctx, x, y, w, headerH, 12);
    ctx.fill();

    // Node Title in Header
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.max(11, 13 * scale)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const truncatedTitle = this.truncateText(ctx, node.title, w - 24 * scale);
    ctx.fillText(truncatedTitle, x + 12 * scale, y + headerH / 2);

    // Body: Badge Type
    const badgeText = this.getNodeBadgeText(node);
    ctx.font = `bold ${Math.max(9, 10 * scale)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(badgeText, x + 12 * scale, y + headerH + 16 * scale);

    // Body: Description or details
    if (node.description) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = `${Math.max(9, 11 * scale)}px "Plus Jakarta Sans", sans-serif`;
      const desc = this.truncateText(ctx, node.description, w - 24 * scale);
      ctx.fillText(desc, x + 12 * scale, y + headerH + 34 * scale);
    }

    // Body: Live State or Payload
    const currentState = liveState || (node as any).state;
    if (currentState && currentState.balance !== undefined) {
      const cur = currentState.currency || '$';
      const balStr = `Balance: ${cur}${Number(currentState.balance).toFixed(2)}`;
      ctx.font = `bold ${Math.max(10, 12 * scale)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#4ade80'; // emerald-400
      ctx.fillText(balStr, x + 12 * scale, y + h - 16 * scale);

      if (currentState.status) {
        ctx.font = `600 ${Math.max(9, 10 * scale)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'right';
        ctx.fillText(currentState.status, x + w - 12 * scale, y + h - 16 * scale);
      }
    } else if ((node as any).valueAmount !== undefined) {
      const cur = (node as any).currency || '$';
      const valStr = `Payload: ${cur}${(node as any).valueAmount}`;
      ctx.font = `bold ${Math.max(10, 12 * scale)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(valStr, x + 12 * scale, y + h - 16 * scale);
    } else if ((node as any).splitPercentageA !== undefined) {
      const splitStr = `Split: ${(node as any).splitPercentageA}% / ${(node as any).splitPercentageB}%`;
      ctx.font = `bold ${Math.max(10, 12 * scale)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#f59e0b'; // amber-500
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

    // Top Dark Glass Bar
    ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
    ctx.fillRect(0, 0, 1920, 64);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 64);
    ctx.lineTo(1920, 64);
    ctx.stroke();

    // Left Logo & Title
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(32, 32, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('FLOW SIMULATOR', 48, 32);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`—  ${scene.title}`, 220, 32);

    // Right: Recording Badge with blinking red dot
    const isBlink = Math.floor(elapsedSec * 2) % 2 === 0;
    ctx.fillStyle = isBlink ? '#ef4444' : '#7f1d1d';
    ctx.beginPath();
    ctx.arc(1730, 32, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 15px "JetBrains Mono", monospace';
    ctx.fillText('REC', 1746, 32);

    const m = Math.floor(elapsedSec / 60).toString().padStart(2, '0');
    const s = Math.floor(elapsedSec % 60).toString().padStart(2, '0');
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`${m}:${s}`, 1786, 32);

    // Step counter
    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.fillText(`Step ${stepIdx + 1}/${totalSteps}`, 1845, 32);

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

    // Glass backdrop
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, hudX, hudY, hudW, hudH, 16);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Step Number Pill
    ctx.fillStyle = '#0369a1';
    this.roundRect(ctx, hudX + 16, hudY + 16, 75, 42, 10);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`STEP ${stepIdx + 1}`, hudX + 53, hudY + 37);

    // Step Summary Title
    ctx.textAlign = 'left';
    ctx.font = 'bold 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(step.summary, hudX + 105, hudY + 28);

    // Step Detail Subtitle
    ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(step.detail, hudX + 105, hudY + 52);

    // Right: Delta Mutation Badge
    const deltaText = step.mutations?.[0]?.deltaText;
    if (deltaText) {
      ctx.font = 'bold 14px "JetBrains Mono", monospace';
      const deltaW = ctx.measureText(deltaText).width + 24;
      ctx.fillStyle = 'rgba(34, 197, 94, 0.15)';
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 1;
      this.roundRect(ctx, hudX + hudW - deltaW - 20, hudY + 22, deltaW, 30, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#4ade80';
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
    const arrowLen = 10 * scale;

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(to.x, to.y);
    ctx.lineTo(to.x - arrowLen * Math.cos(angle - Math.PI / 6), to.y - arrowLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(to.x - arrowLen * Math.cos(angle + Math.PI / 6), to.y - arrowLen * Math.sin(angle + Math.PI / 6));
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

  private getNodeHeaderColor(type: string): string {
    switch (type) {
      case 'start_end':
        return '#064e3b'; // emerald-900
      case 'decision':
      case 'condition':
        return '#78350f'; // amber-900
      case 'data_store':
      case 'entity':
        return '#164e63'; // cyan-900
      case 'loop':
        return '#701a75'; // fuchsia-900
      case 'input_output':
        return '#1e1b4b'; // indigo-950
      case 'fork_join':
        return '#134e4a'; // teal-900
      case 'actor':
        return '#2e1065'; // violet-950
      default:
        return '#0f172a'; // slate-900
    }
  }

  private getNodeBadgeText(node: FlowNode): string {
    switch (node.type) {
      case 'start_end':
        return (node as any).subType === 'start' ? 'TERMINATOR: START' : 'TERMINATOR: END';
      case 'decision':
      case 'condition':
        return 'DECISION GATEWAY';
      case 'data_store':
      case 'entity':
        return 'DATA PERSISTENCE';
      case 'loop':
        return 'LOOP ITERATION';
      case 'input_output':
        return 'INPUT / OUTPUT';
      case 'fork_join':
        return 'CONCURRENCY';
      default:
        return 'PROCESS';
    }
  }
}
