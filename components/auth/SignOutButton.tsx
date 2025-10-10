'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { signOut } from '@/lib/auth/client-auth';

interface SignOutButtonProps {
  className?: string;
  children?: React.ReactNode;
  showIcon?: boolean;
}

/**
 * Sign Out Button Component
 *
 * Handles user sign out with loading state and error handling.
 * Can be used in navigation menus or as standalone button.
 */
export function SignOutButton({
  className = '',
  children,
  showIcon = true,
}: SignOutButtonProps) {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);

    try {
      const { error } = await signOut();

      if (error) {
        console.error('Sign out error:', error);
        // Still redirect even if there's an error
      }

      // Redirect to login page
      router.push('/login');
      router.refresh();
    } catch (err) {
      console.error('Unexpected sign out error:', err);
      // Still redirect
      router.push('/login');
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <button
      onClick={handleSignOut}
      disabled={isSigningOut}
      className={className}
      type="button"
    >
      {showIcon && <LogOut className="h-4 w-4" />}
      {children || (isSigningOut ? 'Signing out...' : 'Sign Out')}
    </button>
  );
}
