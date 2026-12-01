import { BoardSize } from '../go/types';

export type ProGameCategory =
  | 'all'
  | 'alphago'
  | 'alphago-2017'
  | 'shusaku'
  | 'classic'
  | 'modern';

export interface ProGameEntry {
  id: string;
  title: string;
  titleTh: string;
  category: Exclude<ProGameCategory, 'all'>;
  blackPlayer: string;
  blackRank: string;
  whitePlayer: string;
  whiteRank: string;
  date: string;
  event: string;
  result: string;
  komi: number;
  boardSize: BoardSize;
  moveCount?: number;
  summaryTh: string;
  sgf: string;
}
