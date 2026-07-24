import type { Metadata } from 'next';
import VotePage from '@/components/vote/VotePage';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Đăng ký tham gia | Match #${id}`,
    description: 'Đăng ký tham gia trận đấu bóng đá và xem thông tin chia tiền',
    openGraph: {
      title: 'Football Vote - Đăng ký tham gia',
      description: 'Đăng ký và xem mã QR chuyển khoản cho trận đấu',
    },
  };
}

export default async function VoteMatchPage({ params }: Props) {
  const { id } = await params;
  return <VotePage matchId={id} />;
}
