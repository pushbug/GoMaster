import { BoardSize, BLACK, PlayerColor, Point, WHITE } from './types';

export const MAX_SGF_BYTES = 2 * 1024 * 1024; // 2MB per compliance.md
export const MAX_SGF_DEPTH = 64;
export const MAX_SGF_NODES = 10000;

export interface SgfMetadata {
  boardSize: BoardSize;
  komi?: number;
  rules?: string;
  playerBlack?: string;
  playerWhite?: string;
  blackRank?: string;
  whiteRank?: string;
  result?: string;
  date?: string;
  event?: string;
  handicap?: number;
  initialTurn?: PlayerColor;
}

export interface SgfNode {
  id: string;
  move?: {
    color: PlayerColor;
    point: Point | null; // null = PASS
  };
  addBlack: Point[];
  addWhite: Point[];
  comment?: string;
  nodeName?: string;
  markers?: Array<{
    type: 'triangle' | 'square' | 'circle' | 'cross' | 'label';
    point: Point;
    label?: string;
  }>;
  properties: Record<string, string[]>;
  children: SgfNode[];
}

export interface SgfParseResult {
  success: boolean;
  root?: SgfNode;
  metadata?: SgfMetadata;
  nodeCount?: number;
  error?: string;
}

/**
 * Strips dangerous HTML/script tags and control characters from SGF text fields
 * so comments and player names remain safe plain text.
 */
export function sanitizeSgfText(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
}

/**
 * Converts a 2-letter SGF coordinate into Point {x, y}, returning null for pass ('', 'tt').
 */
export function parseSgfCoord(coord: string, size: BoardSize): Point | null {
  const normalized = coord.trim().toLowerCase();
  if (!normalized || normalized.length !== 2) return null;
  if (normalized === 'tt' && size <= 19) return null;

  const x = normalized.charCodeAt(0) - 'a'.charCodeAt(0);
  const y = normalized.charCodeAt(1) - 'a'.charCodeAt(0);
  if (x < 0 || x >= size || y < 0 || y >= size) return null;
  return { x, y };
}

/**
 * Expands single SGF point ("pd") or compressed point rectangle ("aa:cc") into Points.
 */
export function expandSgfPoints(value: string, size: BoardSize): Point[] {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return [];

  const colonIdx = trimmed.indexOf(':');
  if (colonIdx === -1) {
    const pt = parseSgfCoord(trimmed, size);
    return pt ? [pt] : [];
  }

  const startStr = trimmed.slice(0, colonIdx);
  const endStr = trimmed.slice(colonIdx + 1);
  const start = parseSgfCoord(startStr, size);
  const end = parseSgfCoord(endStr, size);
  if (!start || !end) return [];

  const minX = Math.min(start.x, end.x);
  const maxX = Math.max(start.x, end.x);
  const minY = Math.min(start.y, end.y);
  const maxY = Math.max(start.y, end.y);

  const points: Point[] = [];
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      points.push({ x, y });
    }
  }
  return points;
}

function createEmptySgfNode(index: number): SgfNode {
  return {
    id: `node-${index}`,
    addBlack: [],
    addWhite: [],
    properties: Object.create(null) as Record<string, string[]>,
    children: [],
  };
}

function isDangerousKey(key: string): boolean {
  return key === '__proto__' || key === 'constructor' || key === 'prototype';
}

function parseLabelEntry(raw: string, size: BoardSize): { point: Point; label: string } | null {
  const colonIdx = raw.indexOf(':');
  if (colonIdx === -1) return null;
  const coord = raw.slice(0, colonIdx);
  const label = sanitizeSgfText(raw.slice(colonIdx + 1)).slice(0, 4);
  const pt = parseSgfCoord(coord, size);
  if (!pt || !label) return null;
  return { point: pt, label };
}

/**
 * Deterministic iterative character-scanner SGF FF[4] parser.
 * Supports nested (...) variations, multi-value property lists (AB[aa][bb]),
 * point rectangles (AB[aa:cc]), backslash escapes (\]) in C[...], and AppSec caps.
 */
export function parseSgfTree(sgfContent: string): SgfParseResult {
  if (typeof sgfContent !== 'string') {
    return { success: false, error: 'SGF content must be a string' };
  }

  const byteLength = new TextEncoder().encode(sgfContent).length;
  if (byteLength > MAX_SGF_BYTES) {
    return {
      success: false,
      error: `SGF exceeds maximum allowed size of ${MAX_SGF_BYTES} bytes`,
    };
  }

  const len = sgfContent.length;
  let pos = 0;

  // Skip leading whitespace
  while (pos < len && /\s/.test(sgfContent[pos])) pos++;
  if (pos >= len || sgfContent[pos] !== '(') {
    return { success: false, error: 'SGF must begin with "("' };
  }

  interface StackFrame {
    headNode: SgfNode | null;
    tailNode: SgfNode | null;
  }

  const stack: StackFrame[] = [];
  let rootNode: SgfNode | null = null;
  let nodeCounter = 0;

  while (pos < len) {
    const ch = sgfContent[pos];

    if (/\s/.test(ch)) {
      pos++;
      continue;
    }

    if (ch === '(') {
      if (stack.length >= MAX_SGF_DEPTH) {
        return {
          success: false,
          error: `SGF variation nesting exceeds max depth of ${MAX_SGF_DEPTH}`,
        };
      }
      const parentTail = stack.length > 0 ? stack[stack.length - 1].tailNode : null;
      stack.push({ headNode: null, tailNode: parentTail });
      pos++;
      continue;
    }

    if (ch === ')') {
      if (stack.length === 0) {
        return { success: false, error: 'Unbalanced ")" in SGF' };
      }
      stack.pop();
      pos++;
      // Stop after closing the root game tree
      if (stack.length === 0) {
        while (pos < len && /\s/.test(sgfContent[pos])) pos++;
        if (pos < len && sgfContent[pos] === ')') {
          return { success: false, error: 'Unexpected trailing ")" in SGF' };
        }
        break;
      }
      continue;
    }

    if (ch === ';') {
      if (stack.length === 0) {
        return { success: false, error: 'Node ";" found outside "(" tree' };
      }
      if (nodeCounter >= MAX_SGF_NODES) {
        return {
          success: false,
          error: `SGF node count exceeds max limit of ${MAX_SGF_NODES}`,
        };
      }

      pos++; // consume ';'
      const node = createEmptySgfNode(nodeCounter++);
      const top = stack[stack.length - 1];

      if (!rootNode) {
        rootNode = node;
      }
      if (top.tailNode) {
        top.tailNode.children.push(node);
      }
      if (!top.headNode) {
        top.headNode = node;
      }
      top.tailNode = node;

      // Parse properties on this node
      while (pos < len) {
        while (pos < len && /\s/.test(sgfContent[pos])) pos++;
        if (pos >= len) break;

        const nextCh = sgfContent[pos];
        if (nextCh === ';' || nextCh === '(' || nextCh === ')') break;

        // Read property identifier (letters)
        const keyStart = pos;
        while (pos < len && /[A-Za-z]/.test(sgfContent[pos])) {
          pos++;
        }
        const rawKey = sgfContent.slice(keyStart, pos).toUpperCase();
        if (!rawKey) {
          return { success: false, error: `Unexpected token "${sgfContent[pos]}" in SGF` };
        }

        while (pos < len && /\s/.test(sgfContent[pos])) pos++;
        if (pos >= len || sgfContent[pos] !== '[') {
          return { success: false, error: `Expected "[" after property ${rawKey}` };
        }

        const values: string[] = [];
        while (pos < len) {
          while (pos < len && /\s/.test(sgfContent[pos])) pos++;
          if (pos >= len || sgfContent[pos] !== '[') break;

          pos++; // consume '['
          let value = '';
          let closed = false;

          while (pos < len) {
            const c = sgfContent[pos];
            if (c === '\\') {
              if (pos + 1 < len) {
                const escaped = sgfContent[pos + 1];
                if (escaped !== '\n' && escaped !== '\r') {
                  value += escaped;
                }
                pos += 2;
                continue;
              }
              pos++;
              continue;
            }
            if (c === ']') {
              closed = true;
              pos++;
              break;
            }
            value += c;
            pos++;
          }

          if (!closed) {
            return { success: false, error: `Unclosed "[" for property ${rawKey}` };
          }
          values.push(value);
        }

        if (!isDangerousKey(rawKey)) {
          const existing = node.properties[rawKey];
          node.properties[rawKey] = existing ? [...existing, ...values] : values;
        }
      }
      continue;
    }

    return { success: false, error: `Unexpected character "${ch}" in SGF` };
  }

  if (stack.length !== 0) {
    return { success: false, error: 'Unbalanced "(" in SGF (missing closing ")")' };
  }

  if (!rootNode) {
    return { success: false, error: 'SGF contains no game nodes' };
  }

  // Extract and validate board size from root node
  const szRaw = rootNode.properties.SZ?.[0];
  const parsedSize = szRaw ? parseInt(szRaw, 10) : 19;
  if (parsedSize !== 9 && parsedSize !== 13 && parsedSize !== 19) {
    return {
      success: false,
      error: `Unsupported board size in SGF: ${szRaw ?? parsedSize}`,
    };
  }
  const boardSize = parsedSize as BoardSize;

  const kmRaw = rootNode.properties.KM?.[0];
  const parsedKomi = kmRaw !== undefined ? parseFloat(kmRaw) : undefined;
  const haRaw = rootNode.properties.HA?.[0];
  const parsedHa = haRaw !== undefined ? parseInt(haRaw, 10) : undefined;
  const plRaw = rootNode.properties.PL?.[0]?.trim().toUpperCase();

  const metadata: SgfMetadata = {
    boardSize,
    komi: parsedKomi !== undefined && !Number.isNaN(parsedKomi) ? parsedKomi : undefined,
    rules: rootNode.properties.RU?.[0] ? sanitizeSgfText(rootNode.properties.RU[0]) : undefined,
    playerBlack: rootNode.properties.PB?.[0] ? sanitizeSgfText(rootNode.properties.PB[0]) : undefined,
    playerWhite: rootNode.properties.PW?.[0] ? sanitizeSgfText(rootNode.properties.PW[0]) : undefined,
    blackRank: rootNode.properties.BR?.[0] ? sanitizeSgfText(rootNode.properties.BR[0]) : undefined,
    whiteRank: rootNode.properties.WR?.[0] ? sanitizeSgfText(rootNode.properties.WR[0]) : undefined,
    result: rootNode.properties.RE?.[0] ? sanitizeSgfText(rootNode.properties.RE[0]) : undefined,
    date: rootNode.properties.DT?.[0] ? sanitizeSgfText(rootNode.properties.DT[0]) : undefined,
    event: rootNode.properties.EV?.[0] ? sanitizeSgfText(rootNode.properties.EV[0]) : undefined,
    handicap: parsedHa !== undefined && !Number.isNaN(parsedHa) ? parsedHa : undefined,
    initialTurn: plRaw === 'W' ? WHITE : plRaw === 'B' ? BLACK : undefined,
  };

  // Iterative traversal to populate typed moves, setup stones, comments, and markers
  const visitStack: SgfNode[] = [rootNode];
  while (visitStack.length > 0) {
    const current = visitStack.pop()!;
    const props = current.properties;

    if (props.B && props.B.length > 0) {
      current.move = {
        color: BLACK,
        point: parseSgfCoord(props.B[0], boardSize),
      };
    } else if (props.W && props.W.length > 0) {
      current.move = {
        color: WHITE,
        point: parseSgfCoord(props.W[0], boardSize),
      };
    }

    if (props.AB) {
      for (const val of props.AB) {
        current.addBlack.push(...expandSgfPoints(val, boardSize));
      }
    }
    if (props.AW) {
      for (const val of props.AW) {
        current.addWhite.push(...expandSgfPoints(val, boardSize));
      }
    }

    if (props.C?.[0]) {
      current.comment = sanitizeSgfText(props.C[0]);
    }
    if (props.N?.[0]) {
      current.nodeName = sanitizeSgfText(props.N[0]);
    }

    const markers: NonNullable<SgfNode['markers']> = [];
    const markerTags: Array<[string, 'triangle' | 'square' | 'circle' | 'cross']> = [
      ['TR', 'triangle'],
      ['SQ', 'square'],
      ['CR', 'circle'],
      ['MA', 'cross'],
    ];
    for (const [tag, type] of markerTags) {
      if (props[tag]) {
        for (const val of props[tag]) {
          for (const pt of expandSgfPoints(val, boardSize)) {
            markers.push({ type, point: pt });
          }
        }
      }
    }
    if (props.LB) {
      for (const val of props.LB) {
        const parsedLabel = parseLabelEntry(val, boardSize);
        if (parsedLabel) {
          markers.push({
            type: 'label',
            point: parsedLabel.point,
            label: parsedLabel.label,
          });
        }
      }
    }
    if (markers.length > 0) {
      current.markers = markers;
    }

    for (let i = current.children.length - 1; i >= 0; i--) {
      visitStack.push(current.children[i]);
    }
  }

  return {
    success: true,
    root: rootNode,
    metadata,
    nodeCount: nodeCounter,
  };
}
