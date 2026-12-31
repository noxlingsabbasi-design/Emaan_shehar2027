const PETALS = [
  { left: '6%', size: 11, delay: '0s', dur: '15s', drift: '28px', hue: 'rose' },
  { left: '16%', size: 8, delay: '3.2s', dur: '18s', drift: '-24px', hue: 'gold' },
  { left: '28%', size: 12, delay: '6.1s', dur: '16s', drift: '22px', hue: 'rose' },
  { left: '41%', size: 7, delay: '1.5s', dur: '19s', drift: '30px', hue: 'gold' },
  { left: '54%', size: 10, delay: '4.8s', dur: '17s', drift: '-28px', hue: 'rose' },
  { left: '67%', size: 8, delay: '8.2s', dur: '20s', drift: '20px', hue: 'gold' },
  { left: '78%', size: 11, delay: '2.4s', dur: '16.5s', drift: '-22px', hue: 'rose' },
  { left: '89%', size: 9, delay: '5.5s', dur: '18.5s', drift: '-30px', hue: 'rose' },
  { left: '95%', size: 6, delay: '9.4s', dur: '14.5s', drift: '-18px', hue: 'gold' },
  { left: '22%', size: 6, delay: '10.6s', dur: '21s', drift: '18px', hue: 'gold' },
] as const;

export function PetalAtmosphere() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-[15] overflow-hidden"
      aria-hidden="true"
    >
      {PETALS.map((p, idx) => (
        <span
          key={idx}
          className="animate-petal-drift absolute -top-6 block"
          style={
            {
              left: p.left,
              width: `${p.size}px`,
              height: p.hue === 'rose' ? `${Math.round(p.size * 0.72)}px` : `${p.size}px`,
              animationDelay: p.delay,
              animationDuration: p.dur,
              '--drift-x': p.drift,
              borderRadius: p.hue === 'rose' ? '60% 0 60% 0' : '9999px',
              background:
                p.hue === 'rose'
                  ? 'linear-gradient(135deg, rgba(190, 38, 76, 0.85), rgba(255, 138, 163, 0.6))'
                  : 'radial-gradient(circle, rgba(255, 232, 168, 0.9), rgba(244, 201, 122, 0.25))',
              boxShadow:
                p.hue === 'gold'
                  ? '0 0 10px rgba(255, 227, 168, 0.65)'
                  : '0 0 8px rgba(185, 28, 60, 0.35)',
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
