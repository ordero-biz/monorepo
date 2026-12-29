'use client';

import { useRouter } from 'next/navigation';

export const useReplaceFromPath = (sourcePath: string, destination: string) => {
  const router = useRouter();

  return () => {
    // Read the live URL since browser Back can change it before React commits.
    if (window.location.pathname === sourcePath) {
      router.replace(destination);
    }
  };
};
