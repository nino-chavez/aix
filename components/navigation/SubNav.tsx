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
    <div className={cn(
      'sticky top-16 z-30 border-b border-[#2D2D2D] bg-[#1A1A1A] backdrop-blur-sm shadow-sm',
      className
    )}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="flex gap-1 overflow-x-auto h-14">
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
                  'flex items-center gap-2 px-4 h-14 text-sm font-medium whitespace-nowrap transition-all relative',
                  isActive
                    ? 'text-[#FFFFFF] border-b-2 border-brand-500'
                    : 'text-[#9CA3AF] hover:text-[#FFFFFF]'
                )}
              >
                <span className={cn(
                  'flex items-center justify-center w-2 h-2 rounded-full transition-all',
                  isActive
                    ? 'bg-[#FFFFFF]'
                    : 'border border-[#9CA3AF] bg-transparent'
                )} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
