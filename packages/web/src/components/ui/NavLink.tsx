'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface NavLinkProps {
  href: string;
  label: string;
  icon: React.ReactNode;
}

export default function NavLink({ href, label, icon }: NavLinkProps) {
  const pathname = usePathname();
  const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href));

  return (
    <Link href={href} style={{
      display: 'flex', alignItems: 'center', gap: '10px',
      padding: '9px 12px', borderRadius: '8px',
      color: active ? '#fff' : 'rgba(255,255,255,0.6)',
      background: active ? 'rgba(59,130,246,0.25)' : 'transparent',
      textDecoration: 'none', fontSize: '0.875rem', fontWeight: 500,
      transition: 'background 0.15s, color 0.15s',
      borderLeft: active ? '3px solid #3b82f6' : '3px solid transparent',
    }}>
      <span style={{ opacity: active ? 1 : 0.7 }}>{icon}</span>
      {label}
    </Link>
  );
}
