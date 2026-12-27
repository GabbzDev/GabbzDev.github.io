import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

function makeTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export const TIMELINE_TEXTURE_SIZE = { width: 1024, height: 592 };

type Clip = [start: number, length: number, color: string];

const RED = '#D92B2B';
const YELLOW = '#F5C518';
const GREEN = '#1F9D55';

/** Colourful NLE timeline: coloured clips with gray hatched gaps (the silences that get removed). */
export function createTimelineTexture() {
  const { width, height } = TIMELINE_TEXTURE_SIZE;
  return makeTexture(width, height, (ctx) => {
    ctx.fillStyle = '#141922';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#1f2632';
    ctx.fillRect(0, 0, width, 56);
    ctx.fillStyle = '#e8edf5';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('AUTO-CUT  \u2022  timeline_01', 28, 37);
    ctx.fillStyle = '#7ff2b2';
    ctx.beginPath();
    ctx.arc(width - 40, 28, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9fb0c5';
    ctx.font = '20px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('MP4 / MOV', width - 62, 35);
    ctx.textAlign = 'left';

    const left = 96;
    const right = width - 28;
    const span = right - left;

    ctx.strokeStyle = '#3a4556';
    ctx.fillStyle = '#7f8ea3';
    ctx.font = '16px monospace';
    ctx.lineWidth = 2;
    for (let tick = 0; tick <= 16; tick++) {
      const x = left + (span * tick) / 16;
      ctx.beginPath();
      ctx.moveTo(x, tick % 4 === 0 ? 72 : 84);
      ctx.lineTo(x, 96);
      ctx.stroke();
      if (tick % 4 === 0) ctx.fillText('00:0' + tick / 4 * 2, x + 6, 82);
    }

    const tracks: { label: string; y: number; clips: Clip[]; gaps: [number, number][] }[] = [
      {
        label: 'V1',
        y: 120,
        clips: [[0.0, 0.17, RED], [0.2, 0.22, YELLOW], [0.46, 0.14, GREEN], [0.63, 0.2, RED], [0.86, 0.14, YELLOW]],
        gaps: [[0.17, 0.03], [0.42, 0.04], [0.6, 0.03], [0.83, 0.03]],
      },
      {
        label: 'V2',
        y: 238,
        clips: [[0.04, 0.12, GREEN], [0.19, 0.2, RED], [0.44, 0.18, YELLOW], [0.67, 0.12, GREEN], [0.83, 0.17, RED]],
        gaps: [[0.16, 0.03], [0.39, 0.05], [0.62, 0.05], [0.79, 0.04]],
      },
      {
        label: 'A1',
        y: 356,
        clips: [[0.0, 0.15, GREEN], [0.2, 0.18, GREEN], [0.43, 0.15, YELLOW], [0.64, 0.19, GREEN], [0.88, 0.12, GREEN]],
        gaps: [[0.15, 0.05], [0.38, 0.05], [0.58, 0.06], [0.83, 0.05]],
      },
    ];

    for (const track of tracks) {
      ctx.fillStyle = '#1b222e';
      ctx.fillRect(left - 8, track.y - 8, span + 16, 106);
      ctx.fillStyle = '#c4cfdd';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(track.label, 28, track.y + 56);

      for (const [start, length] of track.gaps.map(([s, l]) => [s, l])) {
        const x = left + span * start;
        const w = span * length;
        ctx.save();
        roundRect(ctx, x, track.y, w, 90, 8);
        ctx.clip();
        ctx.fillStyle = '#3d4655';
        ctx.fillRect(x, track.y, w, 90);
        ctx.strokeStyle = '#6b7687';
        ctx.lineWidth = 4;
        for (let hatch = -90; hatch < w + 90; hatch += 16) {
          ctx.beginPath();
          ctx.moveTo(x + hatch, track.y + 90);
          ctx.lineTo(x + hatch + 90, track.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      for (const [start, length, color] of track.clips) {
        const x = left + span * start;
        const w = span * length;
        ctx.fillStyle = color;
        roundRect(ctx, x, track.y, w, 90, 8);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        roundRect(ctx, x + 6, track.y + 6, w - 12, 18, 5);
        ctx.fill();
        if (track.label === 'A1') {
          ctx.strokeStyle = 'rgba(0,0,0,0.38)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let step = 10; step < w - 10; step += 8) {
            const amp = 8 + ((step * 37) % 23);
            ctx.moveTo(x + step, track.y + 58 - amp);
            ctx.lineTo(x + step, track.y + 58 + amp);
          }
          ctx.stroke();
        }
      }
    }

    ctx.fillStyle = '#9fb0c5';
    ctx.font = '18px monospace';
    ctx.fillText('RAW  \u2192  CUT   |   silences: removed', 28, height - 22);
  });
}

/** Seamless rib pattern for the conveyor belt (scrolled via texture offset). */
export function createBeltTexture() {
  const texture = makeTexture(64, 128, (ctx) => {
    ctx.fillStyle = '#2a313c';
    ctx.fillRect(0, 0, 64, 128);
    for (let y = 0; y < 128; y += 32) {
      ctx.fillStyle = '#3e4756';
      ctx.fillRect(0, y, 64, 9);
      ctx.fillStyle = '#1d232c';
      ctx.fillRect(0, y + 9, 64, 3);
    }
    ctx.fillStyle = '#4a5566';
    ctx.fillRect(0, 0, 4, 128);
    ctx.fillRect(60, 0, 4, 128);
  });
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  return texture;
}

let sharedTimelineTexture: CanvasTexture | null = null;
let sharedBeltBaseTexture: CanvasTexture | null = null;

/** Shared static timeline texture pre-created once so project modules never rebuild it on switch. */
export function getSharedTimelineTexture(): CanvasTexture {
  return (sharedTimelineTexture ??= createTimelineTexture());
}

/** Pre-created belt texture cloned per conveyor instance so offset scrolling stays independent. */
export function createSharedBeltInstance(): CanvasTexture {
  const base = (sharedBeltBaseTexture ??= createBeltTexture());
  const instance = base.clone();
  instance.needsUpdate = true;
  return instance;
}

export const GREETING_TEXTURE_SIZE = { width: 960, height: 540 };
/** Position of the connection-icon hub, as a fraction of the screen (x right, y down). */
export const GREETING_NODE_UV = { x: 0.77, y: 0.5 };

export function createGreetingTexture(subtitle: string) {
  const { width, height } = GREETING_TEXTURE_SIZE;
  return makeTexture(width, height, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#0f172a');
    gradient.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 0, width, 44);
    ['#fa6b69', '#f7c851', '#63da94'].forEach((color, index) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(26 + index * 24, 22, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 190px sans-serif';
    ctx.fillText('Ol\u00e1!', 64, 290);
    ctx.fillStyle = '#F5C518';
    roundRect(ctx, 70, 322, 150, 22, 8);
    ctx.fill();
    ctx.fillStyle = '#D92B2B';
    roundRect(ctx, 230, 322, 70, 22, 8);
    ctx.fill();
    ctx.fillStyle = '#1F9D55';
    roundRect(ctx, 310, 322, 46, 22, 8);
    ctx.fill();
    ctx.fillStyle = '#cfe0ff';
    ctx.font = '36px sans-serif';
    ctx.fillText(subtitle, 68, 410);

    // Connection icon: three linked nodes around a central hub.
    const cx = width * GREETING_NODE_UV.x;
    const cy = height * GREETING_NODE_UV.y;
    const satellites: [number, number][] = [[cx - 96, cy - 90], [cx + 104, cy - 48], [cx - 20, cy + 112]];
    ctx.strokeStyle = '#7fb2ff';
    ctx.lineWidth = 6;
    for (const [x, y] of satellites) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#F5C518';
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7fb2ff';
    for (const [x, y] of satellites) {
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 14, cy - 5, 28, 10);
    ctx.fillRect(cx - 5, cy - 14, 10, 28);
  });
}

interface PlacardCopy {
  title: string;
  email: string;
  footer?: string;
}

export function createPlacardTexture({ title, email, footer }: PlacardCopy) {
  const width = 1280;
  const height = 720;
  const margin = 68;
  const domainStart = email.lastIndexOf('@');
  const addressLines = domainStart > 0 ? [email.slice(0, domainStart), email.slice(domainStart)] : [email];
  return makeTexture(width, height, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#F5C518';
    ctx.fillRect(0, 0, width, 188);
    ctx.fillStyle = '#111827';
    ctx.textBaseline = 'middle';
    ctx.font = '900 150px system-ui, sans-serif';
    ctx.fillText(title, margin, 94, width - 2 * margin);
    ctx.font = '800 156px system-ui, sans-serif';
    addressLines.forEach((line, index) => ctx.fillText(line, margin, 314 + index * 166, width - 2 * margin));
    if (footer) {
      ctx.fillStyle = '#374151';
      ctx.font = '600 62px system-ui, sans-serif';
      ctx.fillText(footer, margin, 632, width - 2 * margin);
    }
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, width - 6, height - 6);
  });
}

export function createLabelTexture(text: string, background = '#e5e7eb', ink = '#1f2937') {
  return makeTexture(256, 64, (ctx) => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = ink;
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 34);
  });
}
