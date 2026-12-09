'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export const AdminRouteShortcut: React.FC = () => {
  const router = useRouter();

  useEffect(() => {
    const openAdmin = () => router.push('/admin');
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'a') ||
        (event.altKey && event.key.toLowerCase() === 'p')
      ) {
        event.preventDefault();
        openAdmin();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pakova_admin_login_trigger', openAdmin);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pakova_admin_login_trigger', openAdmin);
    };
  }, [router]);

  return null;
};
