import type { Metadata } from 'next';
import AdminDashboard from '@/components/admin/AdminDashboard';

export const metadata: Metadata = {
  title: 'Admin Dashboard',
  description: 'Quản lý trận đấu và cài đặt hệ thống Football Vote',
};

export default function AdminPage() {
  return <AdminDashboard />;
}
