import logo8Img from '@/assets/LOGO8.png'
import BrandMotifPattern from './BrandMotifPattern'

const LETTERS = [
  ...'Go'.split('').map((c) => ({ c, color: 'text-[#FD6D00]' })),
  ...'Réparr'.split('').map((c) => ({ c, color: 'text-white' })),
]

export default function AppLoader({ message }) {
  return (
    <div className="relative min-h-screen bg-[#0E3864] flex flex-col items-center justify-center p-6 font-sans overflow-hidden">
      <BrandMotifPattern variant="white" opacity={0.03} size="480px" />

      <style>{`
        @keyframes gr-letter-in {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes gr-bar-pulse {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(220%); }
        }
      `}</style>

      <div className="relative z-10 flex flex-col items-center">
        <img
          src={logo8Img}
          alt="GoRéparr"
          className="w-20 h-20 object-contain mb-4"
        />

        <h1 className="font-heading font-black text-3xl tracking-[-0.03em] flex" aria-label="GoRéparr">
          {LETTERS.map((l, i) => (
            <span
              key={i}
              aria-hidden="true"
              className={l.color}
              style={{
                opacity: 0,
                animation: 'gr-letter-in 0.32s cubic-bezier(0.16,1,0.3,1) forwards',
                animationDelay: `${i * 0.07}s`,
              }}
            >
              {l.c}
            </span>
          ))}
        </h1>

        <div className="mt-4 w-28 h-[3px] rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full w-1/2 rounded-full bg-[#FD6D00]"
            style={{ animation: 'gr-bar-pulse 1.15s ease-in-out infinite' }}
          />
        </div>

        {message && (
          <p className="mt-4 text-xs font-semibold text-white/75">{message}</p>
        )}
      </div>
    </div>
  )
}
