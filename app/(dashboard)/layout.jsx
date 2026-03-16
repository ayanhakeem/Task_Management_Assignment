import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifyToken } from '@/lib/auth';

export default async function DashboardLayout({ children }) {
  const cookieStore = cookies();
  const token = cookieStore.get('auth_token')?.value;

  if (!token) {
    redirect('/login');
  }

  try {
    verifyToken(token);
  } catch {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-navy-950 bg-grid">
      {children}
    </div>
  );
}
