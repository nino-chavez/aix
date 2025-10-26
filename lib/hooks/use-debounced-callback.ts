/**
 * Debounced Callback Hook
 * Phase 5, Week 15-16: UI Components
 *
 * Custom React hook for debouncing callback functions.
 * Used for auto-save functionality to reduce API calls during rapid typing.
 */

import { useEffect, useRef, useCallback } from 'react';

/**
 * Creates a debounced version of a callback function.
 *
 * @param callback - The function to debounce
 * @param delay - Delay in milliseconds (default: 2000ms)
 * @returns Debounced version of the callback
 *
 * @example
 * const debouncedSave = useDebouncedCallback((content: string) => {
 *   saveToAPI(content);
 * }, 2000);
 *
 * // Will only trigger after 2 seconds of inactivity
 * debouncedSave(updatedContent);
 */
export function useDebouncedCallback<T extends (...args: any[]) => void>(
  callback: T,
  delay: number = 2000
): T {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const callbackRef = useRef<T>(callback);

  // Update callback ref when callback changes
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return useCallback(
    ((...args: Parameters<T>) => {
      // Clear existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Set new timeout
      timeoutRef.current = setTimeout(() => {
        callbackRef.current(...args);
      }, delay);
    }) as T,
    [delay]
  );
}
