/**
 * Sample test to verify Jest configuration
 */

describe('Project Setup', () => {
  it('should have Jest configured correctly', () => {
    expect(true).toBe(true);
  });

  it('should support TypeScript', () => {
    const greeting: string = 'Hello, World!';
    expect(greeting).toBe('Hello, World!');
  });

  it('should have correct test environment', () => {
    expect(typeof window).toBe('object'); // jsdom loaded for React component testing
  });
});
