import type { Metadata } from 'next';
import LoginForm from '@/components/admin/LoginForm';

export const metadata: Metadata = {
  title: 'Admin Login',
  description: 'Đăng nhập vào Admin Dashboard Football Vote',
};

export default function AdminLoginPage() {
  return <LoginForm />;
}
