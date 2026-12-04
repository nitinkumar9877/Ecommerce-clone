"use client"
import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const HomePage = () => {

  const router = useRouter();
  useEffect(() => {
    router.replace('/home');
  }, [router]);

  return (
    <div>
      Loading...
    </div>
  )
}

export default HomePage
