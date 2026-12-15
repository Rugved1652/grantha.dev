'use client';
import { Button } from '@/ui/components/Button';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pause, Play } from 'lucide-react';

export const HeroMotion = ({ children }: { children: ReactNode }) => {
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [paused, setPaused] = useState(false);

  // Suspend the SVG while readers are working in the playground below it.
  useEffect(() => {
    if (!container.current || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  const label = paused ? 'Play animation' : 'Pause animation';
  const Icon = paused ? Play : Pause;

  return (
    <div ref={container} className="heroMotion" data-paused={paused || !visible}>
      {children}
      <Button
        variant="plain"
        type="button"
        aria-label={label}
        title={label}
        onClick={() => setPaused((current) => !current)}
      >
        <Icon size={13} fill="currentColor" strokeWidth={1} />
      </Button>
    </div>
  );
};
