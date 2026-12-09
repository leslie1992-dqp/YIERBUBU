// 小刘鸭：白色圆胖身体 + 黄色小鸡帽（红鸡冠、额头小菱形）+ 大圆眼 + 橙色鸭嘴。
// 纯 Canvas 2D 矢量绘制。角色坐标系沿用 600×500 场景，坐姿中心 x≈309。

import { clamp, clipAboveKeyboard } from './drawUtils';
import { drawKeyboard, keyboardCenterX, type Facing, type KeyPlacement } from './keyboard';
import { drawMouse, mouseHome, type MousePosition } from './mouse';
import { drawSwivelChair } from './swivelChair';

export const scene = { width: 600, height: 500 };
export type Character = '小刘鸭';

export interface PawMotion {
  aim: { x: number; y: number };
  swing: number;
  pressDepth: number;
  mouseGrip?: number;
}

export interface HeadRubMotion { x: number; y: number; amount: number }
export interface SweatMotion { elapsedMs: number; opacity: number }
export interface HeadHitArea { path: Path2D; cheek?: Path2D; transform: DOMMatrix }
export interface Workstation {
  pressDepths: ReadonlyMap<KeyPlacement, number>;
  mouse: MousePosition;
  devicesFacePet: boolean;
}

const ink = '#3b2f2c';
const fur = '#fffefd';
const hatColor = '#fbe38b';
const combColor = '#e8553b';
const beakColor = '#f6a823';
const blushColor = '#f6b4b0';
const diamondColor = '#f2b13a';
const shadowColor = 'rgba(120, 80, 40, 0.22)';
const outlineWidth = 5.6;

// 椅子仍沿用 667 原图坐标系，与小熊坐姿同一套缩放。
const bearToScene = new DOMMatrix()
  .translate(keyboardCenterX - 7, 318)
  .scale(2)
  .translate(-120, -150);

function fillStroke(ctx: CanvasRenderingContext2D, fill: string): void {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();
}

function drawShadow(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.ellipse(300, 452, 132, 18, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFeet(ctx: CanvasRenderingContext2D): void {
  for (const x of [248, 352]) {
    ctx.beginPath();
    ctx.ellipse(x, 430, 27, 16, 0, 0, Math.PI * 2);
    fillStroke(ctx, fur);
  }
}

function drawBody(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(214, 276);
  ctx.bezierCurveTo(150, 296, 108, 352, 146, 394);
  ctx.bezierCurveTo(186, 426, 414, 426, 454, 394);
  ctx.bezierCurveTo(492, 352, 450, 296, 386, 276);
  ctx.closePath();
  fillStroke(ctx, fur);
}

function drawWings(ctx: CanvasRenderingContext2D): void {
  for (const side of [-1, 1]) {
    const x = 300 + side * 152;
    ctx.beginPath();
    ctx.moveTo(x - side * 14, 322);
    ctx.bezierCurveTo(x + side * 22, 316, x + side * 40, 350, x + side * 18, 374);
    ctx.bezierCurveTo(x + side * 4, 384, x - side * 14, 374, x - side * 18, 358);
    fillStroke(ctx, fur);
  }
}

function headPath(): Path2D {
  const head = new Path2D();
  head.moveTo(192, 180);
  head.bezierCurveTo(192, 108, 244, 90, 300, 90);
  head.bezierCurveTo(356, 90, 408, 108, 408, 180);
  head.bezierCurveTo(416, 256, 368, 302, 300, 302);
  head.bezierCurveTo(232, 302, 184, 256, 192, 180);
  head.closePath();
  return head;
}

const hatEdge = new Path2D(
  'M 190 244 C 200 200 238 178 268 180 C 284 181 291 188 300 188 C 309 188 316 181 332 180 C 362 178 400 200 410 244',
);
const hatBody = new Path2D(
  'M 170 80 L 430 80 L 430 244 L 410 244 '
  + 'C 400 200 362 178 332 180 C 316 181 309 188 300 188 C 291 188 284 181 268 180 C 238 178 200 200 190 244 '
  + 'L 170 244 Z',
);

interface DuckPose { lookX: number; lookY: number; blink: number }

function drawHead(ctx: CanvasRenderingContext2D, pose: DuckPose, head: Path2D): void {
  ctx.fillStyle = fur;
  ctx.fill(head);
  ctx.stroke(head);

  // 帽子包住头顶与两侧脸颊，帽沿在眉眼上方微微下凹。
  ctx.save();
  ctx.clip(head);
  ctx.fillStyle = hatColor;
  ctx.fill(hatBody);
  ctx.stroke(hatEdge);
  ctx.restore();
  ctx.stroke(head);

  ctx.beginPath();
  ctx.moveTo(300, 124);
  ctx.lineTo(312, 138);
  ctx.lineTo(300, 152);
  ctx.lineTo(288, 138);
  ctx.closePath();
  ctx.lineWidth = outlineWidth * 0.75;
  fillStroke(ctx, diamondColor);
  ctx.lineWidth = outlineWidth;

  drawBlush(ctx);
  drawEye(ctx, 250, 214, pose);
  drawEye(ctx, 350, 214, pose);
  drawBeak(ctx, pose);
}

function drawComb(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.translate(322, 102);
  ctx.rotate(0.22);
  ctx.beginPath();
  ctx.moveTo(-52, 10);
  ctx.bezierCurveTo(-70, -16, -62, -52, -38, -56);
  ctx.bezierCurveTo(-22, -58, -12, -46, -10, -34);
  ctx.bezierCurveTo(-8, -64, 22, -76, 40, -56);
  ctx.bezierCurveTo(50, -44, 48, -34, 44, -26);
  ctx.bezierCurveTo(66, -42, 94, -28, 86, -4);
  ctx.bezierCurveTo(82, 10, 64, 16, 46, 10);
  ctx.closePath();
  fillStroke(ctx, combColor);
  ctx.restore();
}

function drawEye(ctx: CanvasRenderingContext2D, x: number, y: number, pose: DuckPose): void {
  const radius = 25;
  const open = 1 - clamp(pose.blink);
  if (open < 0.12) {
    ctx.beginPath();
    ctx.moveTo(x - radius * 0.8, y);
    ctx.quadraticCurveTo(x, y + 8, x + radius * 0.8, y);
    ctx.stroke();
    return;
  }
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * open, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#ffffff');

  const px = x + clamp(pose.lookX, -1, 1) * 8;
  const py = y + clamp(pose.lookY, -1, 1) * 7 * open;
  ctx.beginPath();
  ctx.ellipse(px, py, 11, 11 * open, 0, 0, Math.PI * 2);
  ctx.fillStyle = ink;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(px - 3.5, py - 4 * open, 3.2, 3.2 * open, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
}

function drawBeak(ctx: CanvasRenderingContext2D, pose: DuckPose): void {
  const dx = clamp(pose.lookX, -1, 1) * 5;
  const dy = clamp(pose.lookY, -1, 1) * 3 + 10;
  ctx.save();
  ctx.translate(dx, dy);
  ctx.beginPath();
  ctx.moveTo(262, 252);
  ctx.bezierCurveTo(262, 232, 296, 224, 326, 232);
  ctx.bezierCurveTo(346, 238, 346, 258, 330, 270);
  ctx.bezierCurveTo(306, 284, 268, 276, 262, 252);
  ctx.closePath();
  fillStroke(ctx, beakColor);
  ctx.beginPath();
  ctx.moveTo(266, 252);
  ctx.bezierCurveTo(290, 258, 316, 256, 340, 248);
  ctx.stroke();
  ctx.restore();
}

function drawBlush(ctx: CanvasRenderingContext2D): void {
  for (const side of [-1, 1]) {
    const x = 300 + side * 80;
    ctx.beginPath();
    ctx.ellipse(x, 262, 17, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = blushColor;
    ctx.fill();
    ctx.save();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#e48f8a';
    for (const k of [-4, 4]) {
      ctx.beginPath();
      ctx.moveTo(x + k - 2, 266);
      ctx.lineTo(x + k + 2, 258);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function applyDuckStyle(ctx: CanvasRenderingContext2D): void {
  ctx.lineWidth = outlineWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = ink;
}

/** 静态形象：预览页与外形核对用。 */
export function drawLiuya(ctx: CanvasRenderingContext2D, pose: DuckPose = { lookX: 0, lookY: 0, blink: 0 }): void {
  ctx.save();
  applyDuckStyle(ctx);
  drawShadow(ctx);
  drawFeet(ctx);
  drawBody(ctx);
  drawWings(ctx);
  drawComb(ctx);
  drawHead(ctx, pose, headPath());
  ctx.restore();
}

const restLeft = { x: 246, y: 392 };
const restRight = { x: 378, y: 392 };
const shoulderLeft = { x: 262, y: 348 };
const shoulderRight = { x: 368, y: 348 };

/** 一只翅膀去够键帽或鼠标：从肩点画一条带描边的软管，末端是圆爪。 */
function drawArm(
  ctx: CanvasRenderingContext2D, shoulder: { x: number; y: number }, rest: { x: number; y: number },
  motion: PawMotion | null,
): void {
  const swing = motion ? clamp(motion.swing) : 0;
  const aim = motion?.aim ?? rest;
  const tip = {
    x: rest.x + (aim.x - rest.x) * swing,
    y: rest.y + (aim.y - rest.y) * swing,
  };
  const mid = {
    x: (shoulder.x + tip.x) / 2 + (tip.x < shoulder.x ? -10 : 10),
    y: (shoulder.y + tip.y) / 2 + 12,
  };

  ctx.beginPath();
  ctx.moveTo(shoulder.x, shoulder.y);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y);
  ctx.lineWidth = 36;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.lineWidth = 26;
  ctx.strokeStyle = fur;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(tip.x, tip.y + 2, 19, 16, 0, 0, Math.PI * 2);
  ctx.lineWidth = outlineWidth;
  ctx.strokeStyle = ink;
  fillStroke(ctx, fur);
}

function drawSweat(ctx: CanvasRenderingContext2D, sweat: SweatMotion | null): void {
  if (!sweat || sweat.opacity <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= sweat.opacity;
  for (const [x, y, size] of [[428, 150, 1], [446, 178, 0.75]] as const) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.bezierCurveTo(5, -2, 7, 3, 4, 6);
    ctx.bezierCurveTo(1, 9, -1, 9, -4, 6);
    ctx.bezierCurveTo(-7, 3, -5, -2, 0, -9);
    ctx.closePath();
    ctx.fillStyle = '#9fd8ef';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#5a8ca3';
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function blinkAt(): number {
  const phase = (performance.now() % 3600) / 3600;
  return phase > 0.93 ? Math.sin(((phase - 0.93) / 0.07) * Math.PI) : 0;
}

function lookFrom(facing: Facing): number {
  return facing === 'left' ? -1 : facing === 'right' ? 1 : 0;
}

export function drawLiuyaScene(
  ctx: CanvasRenderingContext2D, leftMotion: PawMotion | null, rightMotion: PawMotion | null,
  workstation: Workstation, facing: Facing, rub: HeadRubMotion,
  sweat: SweatMotion | null, workstationOpacity = 1,
): HeadHitArea {
  const bob = Math.sin(performance.now() / 900) * 1.6;
  // 角色按 0.78 缩小，脚底落在键盘后沿略上方，身体坐在键盘后面。
  const base = new DOMMatrix()
    .translate(300 + 9 + rub.x * 0.04, 306 + bob + rub.y * 0.04)
    .scale(0.78)
    .translate(-300, -300);

  // 转椅在角色身后，同样裁掉键盘前沿以下的区域。
  ctx.save();
  clipAboveKeyboard(ctx);
  ctx.transform(bearToScene.a, bearToScene.b, bearToScene.c, bearToScene.d, bearToScene.e, bearToScene.f);
  drawSwivelChair(ctx, 0, false);
  ctx.restore();

  ctx.save();
  ctx.transform(base.a, base.b, base.c, base.d, base.e, base.f);
  applyDuckStyle(ctx);
  drawShadow(ctx);
  drawFeet(ctx);
  drawBody(ctx);
  drawWings(ctx);
  ctx.restore();

  if (workstationOpacity > 0) {
    ctx.save();
    ctx.globalAlpha *= workstationOpacity;
    drawKeyboard(ctx, workstation.pressDepths, '小刘鸭', workstation.devicesFacePet);
    drawMouse(ctx, workstation.mouse, false, workstation.devicesFacePet);
    ctx.restore();
  }

  // 双翅在键盘之上，按落点伸手去够键帽或鼠标。
  ctx.save();
  applyDuckStyle(ctx);
  drawArm(ctx, shoulderLeft, restLeft, leftMotion);
  drawArm(ctx, shoulderRight, restRight, rightMotion);
  ctx.restore();

  ctx.save();
  ctx.transform(base.a, base.b, base.c, base.d, base.e, base.f);
  ctx.translate(300, 300);
  ctx.rotate(rub.x * 0.0016);
  ctx.translate(-300, -300);
  applyDuckStyle(ctx);
  drawComb(ctx);
  const head = headPath();
  const pose: DuckPose = {
    lookX: lookFrom(facing) + clamp(rub.x / 60, -1, 1) * 0.3,
    lookY: clamp(rub.y / 60, -1, 1) * 0.4,
    blink: blinkAt(),
  };
  drawHead(ctx, pose, head);
  const transform = ctx.getTransform();
  ctx.restore();

  drawSweat(ctx, sweat);

  return { path: head, transform };
}

export { mouseHome };
