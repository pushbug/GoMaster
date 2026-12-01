import { BLACK, BoardSize, EMPTY, Point, Stone } from './types';

export type BoardMarkerType =
  | 'triangle'
  | 'square'
  | 'circle'
  | 'cross'
  | 'label'
  | 'correct'
  | 'wrong';

export interface BoardMarker {
  point: Point;
  type: BoardMarkerType;
  label?: string;
}

function getMarkerStrokeColor(
  stone: Stone,
  type: BoardMarkerType,
  boardTheme: 'wood' | 'slate' | 'minimal'
): string {
  if (type === 'correct') return '#10b981'; // emerald-500
  if (type === 'wrong') return '#ef4444';   // red-500
  if (stone === BLACK) return '#f8fafc';
  if (stone !== EMPTY) return '#09090b';
  return boardTheme === 'slate' ? '#e4e4e7' : '#18181b';
}

/**
 * Draws geometric SGF/pedagogical markers (triangle, square, circle, cross, label, correct, wrong).
 */
export function drawBoardMarkers(
  ctx: CanvasRenderingContext2D,
  markers: BoardMarker[],
  board: Stone[][],
  boardSize: BoardSize,
  coordMargin: number,
  cellSize: number,
  stoneRadius: number,
  boardTheme: 'wood' | 'slate' | 'minimal' = 'wood'
): void {
  if (!markers || markers.length === 0) return;

  for (const marker of markers) {
    const { x, y } = marker.point;
    if (x < 0 || x >= boardSize || y < 0 || y >= boardSize) continue;

    const stone = board[y]?.[x] ?? EMPTY;
    const cx = coordMargin + x * cellSize;
    const cy = coordMargin + y * cellSize;
    const color = getMarkerStrokeColor(stone, marker.type, boardTheme);
    const r = stoneRadius * 0.48;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1.8, stoneRadius * 0.14);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (marker.type === 'triangle') {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r * 0.866, cy + r * 0.5);
      ctx.lineTo(cx - r * 0.866, cy + r * 0.5);
      ctx.closePath();
      ctx.stroke();
    } else if (marker.type === 'square') {
      const s = r * 0.85;
      ctx.strokeRect(cx - s, cy - s, s * 2, s * 2);
    } else if (marker.type === 'circle' || marker.type === 'correct') {
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
      ctx.stroke();
      if (marker.type === 'correct') {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
        ctx.fill();
      }
    } else if (marker.type === 'cross' || marker.type === 'wrong') {
      const c = r * 0.85;
      ctx.beginPath();
      ctx.moveTo(cx - c, cy - c);
      ctx.lineTo(cx + c, cy + c);
      ctx.moveTo(cx + c, cy - c);
      ctx.lineTo(cx - c, cy + c);
      ctx.stroke();
    } else if (marker.type === 'label' && marker.label) {
      if (stone === EMPTY) {
        // Clear grid lines behind text on empty intersections
        ctx.save();
        ctx.fillStyle =
          boardTheme === 'slate' ? '#27272a' : boardTheme === 'minimal' ? '#f4f4f5' : '#deb066';
        ctx.beginPath();
        ctx.arc(cx, cy, stoneRadius * 0.62, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const fontSize = Math.max(10, Math.round(stoneRadius * 0.95));
      ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(marker.label.slice(0, 4), cx, cy);
    }

    ctx.restore();
  }
}
