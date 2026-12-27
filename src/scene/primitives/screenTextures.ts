import { CanvasTexture, SRGBColorSpace } from 'three';

const WIDTH = 768;
const HEIGHT = 432;

function makeScreen(draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  if (context) draw(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createTerminalTexture() {
  return makeScreen((ctx) => {
    ctx.fillStyle = '#101923';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = '#202e3b';
    ctx.fillRect(0, 0, WIDTH, 42);
    ['#fa6b69', '#f7c851', '#63da94'].forEach((color, index) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(22 + index * 21, 21, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.font = '19px monospace';
    ctx.fillStyle = '#c2d7e2';
    ctx.fillText('bash — /workspace', 287, 27);
    ctx.font = 'bold 27px monospace';
    ctx.fillStyle = '#7ff2b2';
    const host = 'gabbz@portable-penguin';
    ctx.fillText(host, 25, 88);
    ctx.fillStyle = '#c4dfff';
    ctx.fillText(':~ $', 25 + ctx.measureText(host).width, 88);

    ctx.font = '23px monospace';
    const lines = [
      ['#eef7ff', './status.sh --summary'],
      ['#7ff2b2', '●  Fedora Linux    ready'],
      ['#ffcd82', '●  Btrfs           mounted'],
      ['#91c7ff', '●  RAM overlay     active'],
    ];
    for (const [index, [color, line]] of lines.entries()) {
      ctx.fillStyle = color;
      ctx.fillText(line, 25, 129 + index * 36);
    }

    ctx.fillStyle = '#162732';
    ctx.fillRect(25, 265, 718, 138);
    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = '#a9c8d7';
    ctx.fillText('CPU  18%', 42, 293);
    ctx.fillText('MEM  32%', 583, 293);
    ctx.strokeStyle = '#2d4655';
    ctx.lineWidth = 1;
    for (let y = 314; y < 390; y += 23) {
      ctx.beginPath();
      ctx.moveTo(42, y);
      ctx.lineTo(724, y);
      ctx.stroke();
    }
    ctx.beginPath();
    [9, 14, 12, 31, 22, 37, 24, 28, 48, 40, 52, 23, 30, 19, 27, 25, 33, 24]
      .forEach((value, index) => ctx.lineTo(42 + index * 40, 385 - value));
    ctx.strokeStyle = '#72e9ae';
    ctx.lineWidth = 3;
    ctx.stroke();
  });
}

type Point = [number, number];

export function createViewportTexture() {
  return makeScreen((ctx) => {
    ctx.fillStyle = '#292d35';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const panelX = 609;
    const header = 42;
    const horizon = 126;

    function line(start: Point, end: Point, color: string, width = 1) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(...start);
      ctx.lineTo(...end);
      ctx.stroke();
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, header, panelX, HEIGHT - header);
    ctx.clip();
    for (let x = -1000; x < 1600; x += 88) {
      line([292, horizon], [x, HEIGHT], '#464e5b');
    }
    for (const y of [133, 141, 153, 171, 195, 226, 266, 318, 386]) {
      line([0, y], [panelX, y], '#464e5b');
    }
    line([0, 355], [panelX, 247], '#a65b64', 2);
    line([450, HEIGHT], [292, horizon], '#609970', 2);

    const vertices: Point[] = [
      [217, 163], [322, 193], [411, 146], [306, 121],
      [217, 266], [322, 303], [411, 253], [306, 216],
    ];
    function face(indices: number[], fill: string, stroke: string) {
      ctx.beginPath();
      for (const index of indices) ctx.lineTo(...vertices[index]);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    face([0, 1, 2, 3], '#42536a', '#ffbd78');
    face([0, 1, 5, 4], '#374860', '#ffab64');
    face([1, 2, 6, 5], '#2a394f', '#ffab64');
    ctx.setLineDash([6, 5]);
    for (const index of [3, 4, 6]) line(vertices[index], vertices[7], '#8dadd0');
    ctx.setLineDash([]);
    for (const index of [0, 1, 2, 3, 4, 5, 6]) {
      const [x, y] = vertices[index];
      ctx.fillStyle = '#ffcc92';
      ctx.fillRect(x - 3, y - 3, 6, 6);
    }
    ctx.restore();

    ctx.fillStyle = '#1e2128';
    ctx.fillRect(0, 0, WIDTH, header);
    ctx.fillRect(panelX, header, WIDTH - panelX, HEIGHT - header);
    ctx.fillStyle = '#f0f3f8';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('3D Viewport', 17, 27);
    ctx.font = '17px sans-serif';
    ctx.fillText('Edit Mode', 164, 27);
    ctx.fillText('Scene', 625, 70);
    ctx.fillStyle = '#394b63';
    ctx.fillRect(panelX + 9, 83, 141, 29);
    ctx.fillStyle = '#ffbd78';
    ctx.fillText('◇  Cube', 629, 103);
    ctx.fillStyle = '#c2ccda';
    ctx.fillText('Transform', 625, 150);
    ctx.font = '16px monospace';
    ctx.fillText('X   0.00', 628, 184);
    ctx.fillText('Y   0.00', 628, 209);
    ctx.fillText('Z   0.00', 628, 234);
    ctx.fillText('Perspective', 18, 71);

  });
}
