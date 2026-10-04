import logo8Img from '@/assets/LOGO8.png'

const LETTERS = [
  ...'Go'.split('').map((c) => ({ c, color: 'text-[#FD6D00]' })),
  ...'Réparr'.split('').map((c) => ({ c, color: 'text-white' })),
]

export default function AppLoader({ message }) {
  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6 font-sans">
      <style>{`
        @keyframes gr-letter-in {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <img
        src={logo8Img}
        alt="GoRéparr"
        className="w-20 h-20 object-contain animate-pulse mb-5"
      />

      <h1 className="font-heading font-black italic text-3xl tracking-tight flex" aria-label="GoRéparr">
        {LETTERS.map((l, i) => (
          <span
            key={i}
            aria-hidden="true"
            className={l.color}
            style={{
              opacity: 0,
              animation: 'gr-letter-in 0.35s ease-out forwards',
              animationDelay: `${i * 0.09}s`,
            }}
          >
            {l.c}
          </span>
        ))}
      </h1>

      {message && (
        <p className="mt-4 text-xs font-semibold text-slate-400">{message}</p>
      )}
    </div>
  )
}
