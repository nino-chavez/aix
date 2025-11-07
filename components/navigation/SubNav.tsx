'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';

interface SubNavItem {
  href: string;
  label: string;
}

interface SubNavProps {
  items: SubNavItem[];
  className?: string;
  preserveQueryKeys?: string[];
}

export function SubNav({ items, className, preserveQueryKeys = [] }: SubNavProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <div className={cn('border-b border-white/10 bg-black/40 backdrop-blur-sm', className)}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="flex gap-1 overflow-x-auto">
          {items.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            let href = item.href;

            if (preserveQueryKeys.length > 0 && searchParams) {
              const params = new URLSearchParams();
              preserveQueryKeys.forEach((key) => {
                const value = searchParams.get(key);
                if (value) {
                  params.set(key, value);
                }
              });
              const queryString = params.toString();
              href = queryString ? `${item.href}?${queryString}` : item.href;
            }

            return (
              <Link
                key={item.href}
                href={href}
                className={cn(
                  'px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-all',
                  isActive
                    ? 'border-white text-white'
                    : 'border-transparent text-white/60 hover:text-white hover:border-white/30'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
