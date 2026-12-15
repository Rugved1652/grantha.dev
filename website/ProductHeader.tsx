'use client';
import { Button } from '@/ui/components/Button';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from 'next-themes';
import { navigation, site, sourceHref } from '@/grantha.config';
import { GitHubMark } from './GitHubMark';

export const ProductHeader = () => {
  const path = usePathname();
  const home = path === '/';
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <header
      id="top"
      className="productHeader"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <div className="productWidth">
        <Link href="/" className="brand" aria-current={home ? 'page' : undefined}>
          <span />
          <strong>{site.brand}</strong>
        </Link>
        <Button
          variant="plain"
          ref={toggle}
          className="productMenu"
          aria-expanded={open}
          aria-label="Main menu"
          aria-controls="product-links"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </Button>
        <nav id="product-links" data-open={open} aria-label="Main" onClick={() => setOpen(false)}>
          {navigation.website.map(({ label, href }) => (
            <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        <Button
          variant="plain"
          className="theme"
          aria-label="Switch theme"
          title="Switch theme"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
        >
          <Sun size={18} />
          <Moon size={18} />
        </Button>
        <a
          className="productGitHub"
          href={home || site.repository ? sourceHref : '/' + sourceHref}
          aria-label="GitHub"
          title={site.repository ? 'View Grantha.dev on GitHub' : 'GitHub repository coming soon'}
          onClick={() => setOpen(false)}
        >
          <GitHubMark />
          <span>GitHub</span>
        </a>
      </div>
    </header>
  );
};
