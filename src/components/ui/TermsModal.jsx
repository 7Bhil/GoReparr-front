import { useState, useRef, useEffect } from 'react'
import { X, FileText, CheckCircle2, ChevronDown } from 'lucide-react'
import termsText from '@/content/conditions-utilisation.md?raw'

/**
 * Modal displaying the Conditions d'utilisation (source: conditions-utilisation.md).
 * The "Accepter" button is enabled only once the user has scrolled to the bottom.
 */
export default function TermsModal({ open, onClose, onAccept }) {
  const [reachedEnd, setReachedEnd] = useState(false)
  const scrollRef = useRef(null)

  useEffect(() => {
    if (open) setReachedEnd(false)
  }, [open])

  if (!open) return null

  const handleScroll = (e) => {
    const el = e.currentTarget
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 24) setReachedEnd(true)
  }

  return (
    <div className="fixed inset-0 z-[100000] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-[#F97316]" />
            <h2 className="font-heading font-extrabold text-[#0E3864]">Conditions d'utilisation</h2>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500" aria-label="Fermer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto px-6 py-5 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
          {termsText}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            {!reachedEnd && <ChevronDown className="w-4 h-4 animate-bounce text-[#F97316]" />}
            {reachedEnd ? 'Vous pouvez maintenant accepter.' : 'Faites défiler jusqu\'en bas pour pouvoir accepter.'}
          </p>
          <button
            type="button"
            disabled={!reachedEnd}
            onClick={() => { onAccept(); onClose() }}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#F97316] text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-orange-600 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" /> J'ai lu et j'accepte
          </button>
        </div>
      </div>
    </div>
  )
}
