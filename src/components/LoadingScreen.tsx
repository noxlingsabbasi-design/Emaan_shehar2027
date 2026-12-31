interface LoadingScreenProps {
  visible: boolean;
}

export function LoadingScreen({ visible }: LoadingScreenProps) {
  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090B1A] transition-opacity duration-700">
      {/* Subtle twinkling starfield */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 28 }).map((_, i) => (
          <span
            key={i}
            className="animate-twinkle absolute rounded-full bg-[#FFE3A8]"
            style={{
              width: `${(i % 3) + 1.5}px`,
              height: `${(i % 3) + 1.5}px`,
              left: `${(i * 37) % 100}%`,
              top: `${(i * 53) % 100}%`,
              animationDelay: `${(i * 0.19) % 2.8}s`,
            }}
          />
        ))}
      </div>

      <div className="relative flex flex-col items-center px-6 text-center">
        <div className="mb-5 h-10 w-10 rounded-full border-2 border-[#F4C97A]/25 border-t-[#F4C97A] animate-spin" />
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-wide text-[#FBF3E4]">
          New Year Surprise
        </h1>
        <p className="mt-2 text-sm text-[#F4C97A]/80 tracking-wide">
          Preparing Emaan &amp; Shehar&apos;s little world for 2027...
        </p>
      </div>
    </div>
  );
}
