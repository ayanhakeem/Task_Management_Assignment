import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import TaskDashboard from '@/components/TaskDashboard';

export const metadata = {
  title: 'My Tasks — TaskFlow',
};

async function getUserFromCookies() {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('auth_token')?.value;
    if (!token) return null;
    return verifyToken(token);
  } catch {
    return null;
  }
}

export default async function TasksPage() {
  const user = await getUserFromCookies();
  return <TaskDashboard user={user} />;
}
