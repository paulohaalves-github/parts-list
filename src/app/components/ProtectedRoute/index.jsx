'use client';

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ProtectedRoute({ children, allowedRoles }) {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated' || 
        (status === 'authenticated' && !allowedRoles.includes(session.user.role))) {
      router.push('/login');
    }
  }, [status, session, allowedRoles, router]);

  if (status === 'loading' || 
      status === 'unauthenticated' || 
      (status === 'authenticated' && !allowedRoles.includes(session.user.role))) {
    return <div>Carregando...</div>;
  }

  return children;
}