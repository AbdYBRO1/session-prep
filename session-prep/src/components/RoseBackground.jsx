import { useMemo } from 'react';

// Общий фон: фото розы (public/rose.jpg), падающие лепестки, светящиеся огоньки.
// Использование: корневому div страницы добавьте "relative isolate" и положите <RoseBackground /> первым ребёнком.
export default function RoseBackground({
  photoOpacity = 'opacity-20',
  petalCount = 9,
  moteCount = 6,
}) {
  const petals = useMemo(
    () =>
      Array.from({ length: petalCount }, (_, i) => {
        const dur = 14 + Math.random() * 12;
        return {
          id: i,
          left: Math.random() * 100,
          size: 10 + Math.random() * 14,
          dur,
          delay: -Math.random() * dur,
          drift: Math.random() * 160 - 80,
          op: 0.3 + Math.random() * 0.3,
          tone: i % 3 === 0 ? 'var(--color-secondary, #A66373)' : 'var(--color-primary, #D48496)',
        };
      }),
    [petalCount]
  );

  const motes = useMemo(
    () =>
      Array.from({ length: moteCount }, (_, i) => {
        const dur = 12 + Math.random() * 14;
        return {
          id: i,
          left: Math.random() * 100,
          size: 3 + Math.random() * 4,
          dur,
          delay: -Math.random() * dur,
          drift: Math.random() * 60 - 30,
        };
      }),
    [moteCount]
  );

  return (
    <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      <style>{`
        @keyframes sp-zoom { from { transform: scale(1.05); } to { transform: scale(1.16); } }
        @keyframes sp-fall {
          0%   { transform: translate3d(0, -10vh, 0) rotate(0deg); opacity: 0; }
          10%  { opacity: var(--op); }
          50%  { transform: translate3d(calc(var(--drift) * -0.6), 55vh, 0) rotate(260deg); }
          100% { transform: translate3d(var(--drift), 112vh, 0) rotate(540deg); opacity: 0; }
        }
        @keyframes sp-rise {
          0%   { transform: translate3d(0, 0, 0); opacity: 0; }
          15%  { opacity: 0.9; }
          100% { transform: translate3d(var(--drift), -105vh, 0); opacity: 0; }
        }
        @keyframes sp-in { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
        .sp-zoom  { animation: sp-zoom 32s ease-in-out infinite alternate; }
        .sp-petal { animation: sp-fall var(--dur) linear var(--delay) infinite; border-radius: 150% 0 150% 0; }
        .sp-mote  { animation: sp-rise var(--dur) ease-in-out var(--delay) infinite; }
        .sp-in    { animation: sp-in 0.6s ease-out both; }
        @media (prefers-reduced-motion: reduce) {
          .sp-zoom, .sp-petal, .sp-mote, .sp-in { animation: none !important; }
          .sp-petal, .sp-mote { display: none; }
        }
      `}</style>

      <div
        className={`sp-zoom absolute inset-0 bg-cover bg-center ${photoOpacity}`}
        style={{ backgroundImage: "url('/rose.jpg')" }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at top, rgba(24,16,19,0.35) 0%, rgba(24,16,19,0.85) 75%, #181013 100%)',
        }}
      />
      <div
        className="absolute -top-32 -left-24 w-96 h-96 rounded-full blur-3xl opacity-15"
        style={{ background: 'var(--color-primary, #D48496)' }}
      />

      {petals.map((p) => (
        <span
          key={p.id}
          className="sp-petal absolute"
          style={{
            left: `${p.left}%`,
            top: 0,
            width: p.size,
            height: p.size * 0.7,
            background: p.tone,
            '--dur': `${p.dur}s`,
            '--delay': `${p.delay}s`,
            '--drift': `${p.drift}px`,
            '--op': p.op,
            opacity: 0,
          }}
        />
      ))}

      {motes.map((m) => (
        <span
          key={m.id}
          className="sp-mote absolute rounded-full"
          style={{
            left: `${m.left}%`,
            bottom: '-3%',
            width: m.size,
            height: m.size,
            background: 'var(--color-primary, #D48496)',
            boxShadow: '0 0 10px 2px rgba(212,132,150,0.55)',
            '--dur': `${m.dur}s`,
            '--delay': `${m.delay}s`,
            '--drift': `${m.drift}px`,
            opacity: 0,
          }}
        />
      ))}
    </div>
  );
}