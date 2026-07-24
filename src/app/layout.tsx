import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import ToastContainer from '@/components/ui/Toast';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'FootballVote - Vote Đá Bóng & Chia Tiền Tự Động',
    template: '%s | FootballVote',
  },
  description: 'Hệ thống đăng ký tham gia đá bóng và chia tiền sân tự động. Tạo link vote, theo dõi danh sách người chơi và thanh toán qua QR code.',
  keywords: ['football vote', 'đá bóng', 'chia tiền sân', 'vietqr', 'football'],
  openGraph: {
    type: 'website',
    title: 'FootballVote - Vote Đá Bóng & Chia Tiền',
    description: 'Hệ thống đăng ký tham gia đá bóng và chia tiền sân tự động',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={inter.variable}>
      <body className="antialiased font-sans bg-gray-950 text-white">
        {children}
        <ToastContainer />
      </body>
    </html>
  );
}
