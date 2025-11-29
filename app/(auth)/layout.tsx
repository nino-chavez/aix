/**
 * Auth Layout
 * Vercel-inspired minimal layout for authentication pages
 */

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-black text-white relative overflow-x-hidden">
      {/* Vercel-style grid background */}
      <div className="fixed inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none z-0" />

      {/* Gradient orbs */}
      <div className="fixed w-[600px] h-[600px] rounded-full blur-[100px] opacity-15 pointer-events-none z-0 bg-gradient-to-br from-blue-500 to-purple-600 -top-[300px] -right-[200px]" />
      <div className="fixed w-[600px] h-[600px] rounded-full blur-[100px] opacity-15 pointer-events-none z-0 bg-gradient-to-br from-pink-500 to-purple-600 -bottom-[300px] -left-[200px]" />

      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          {/* Branding */}
          <div className="text-center mb-12">
            <div className="inline-block mb-6 px-4 py-2 bg-white/5 border border-white/10 rounded-full text-xs font-medium tracking-wider text-white/70">
              SIGNAL X STUDIO
            </div>
            <h1 className="text-4xl font-bold mb-2 bg-gradient-to-b from-white to-white/70 bg-clip-text text-transparent">
              AIX
            </h1>
            <p className="text-white/50 text-xs">
              Measure Your AI Visibility
            </p>
          </div>

          {/* Auth Form */}
          {children}
        </div>
      </div>
    </div>
  );
}
