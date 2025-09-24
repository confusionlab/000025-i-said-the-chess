'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

interface BackButtonProps {
  href?: string;
  className?: string;
}

export default function BackButton({ href }: BackButtonProps) {
  const router = useRouter();

  const handleClick = () => {
    if (href) {
      router.push(href);
    } else {
      router.push('/');
    }
  };

  return (
    <Button onClick={handleClick} className={`cursor-pointer`}>
      <img src="/assets/home.png" alt="Back" className="h-6 w-6 object-cover" />
    </Button>
  );
}
