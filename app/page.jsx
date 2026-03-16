import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

export default async function HomePage() {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('auth_token')?.value;

    if (token) {
      verifyToken(token);
      redirect('/tasks');
    } else {
      redirect('/login');
    }
  } catch {
    redirect('/login');
  }
}