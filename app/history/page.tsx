import type { Metadata } from 'next';
import { HistoryWorkspace } from '@/components/history/HistoryWorkspace';

export const metadata: Metadata = {
  title: 'GoMaster — ปฏิทินประวัติการแข่งขัน (Match Calendar)',
  description: 'ตรวจสอบสถิติการเล่นรายเดือน ชนะติดต่อกันสูงสุด และเปิดกระดานทบทวนเกมย้อนหลัง',
};

export default function HistoryPage() {
  return <HistoryWorkspace />;
}
