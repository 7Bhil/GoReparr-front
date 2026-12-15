import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ShieldCheck, Clock, FileText, Check } from 'lucide-react'
import BrandMotifPattern from '@/components/ui/BrandMotifPattern'
import SEOHead from '@/components/ui/SEOHead'
import LoginFormCard from '@/components/auth/LoginFormCard'
import SignupFormCard from '@/components/auth/SignupFormCard'
import { SIGNUP_STEPS } from '@/components/auth/signupSteps'
import logoLightImg from '@/assets/logo9.png'
import logoImg from '@/assets/logo sans bg.png'

export default function AuthPortal({ initialMode = null }) {
  const location = useLocation()
  const navigate = useNavigate()

  const routeMode =
    location.pathname === '/signup'
      ? 'signup'
      : location.pathname === '/login'
      ? 'login'
      : null

  const [fallbackMode, setFallbackMode] = useState(initialMode || 'login')
  const mode = routeMode || fallbackMode
  const isSignup = mode === 'signup'

  const [signupStep, setSignupStep] = useState(1)
  const [signupSuccess, setSignupSuccess] = useState(false)

  const switchMode = (targetMode) => {
    setFallbackMode(targetMode)
    const targetPath = targetMode === 'signup' ? '/signup' : '/login'
    if (location.pathname !== targetPath) {
      navigate(targetPath)
    }
  }

  return (
    <div className="min-h-[100svh] bg-[#EBF0F6] font-sans text-[#0E2239] overflow-x-clip">
      <SEOHead
        title={isSignup ? 'Créer un compte | GoRéparr Bénin' : 'Connexion | GoRéparr Bénin'}
        description={
          isSignup
            ? 'Créez votre compte GoRéparr gratuit pour commander un artisan certifié au Bénin.'
            : 'Connectez-vous à votre espace GoRéparr client, artisan ou entreprise.'
        }
        canonical={`https://goreparr.com/${isSignup ? 'signup' : 'login'}`}
      />

      {/* ==================== DESKTOP SLIDING SPLIT PORTAL (lg+) ==================== */}
      <div className="hidden lg:grid lg:grid-cols-2 min-h-[100svh] relative overflow-hidden">
        {/* LEFT HALF: Inscription (visible when isSignup === true) */}
        <section
          aria-hidden={!isSignup}
          inert={!isSignup ? true : undefined}
          className={`relative z-10 flex flex-col justify-center items-center p-10 xl:p-14 gp-auth-layer ${
            isSignup
              ? 'opacity-100 translate-x-0 pointer-events-auto'
              : 'opacity-0 -translate-x-6 pointer-events-none select-none'
          }`}
        >
          <div className="w-full max-w-lg space-y-5">
            <div className="flex items-center justify-between">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#4A5D75] hover:text-[#0E3864] transition-colors font-heading"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Retour à l&apos;accueil</span>
              </Link>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0E3864]/70 font-heading">
                Nouveau compte
              </span>
            </div>

            <SignupFormCard
              step={signupStep}
              setStep={setSignupStep}
              showSuccess={signupSuccess}
              setShowSuccess={setSignupSuccess}
              onSwitchToLogin={() => switchMode('login')}
            />
          </div>
        </section>

        {/* RIGHT HALF: Connexion (visible when isSignup === false) */}
        <section
          aria-hidden={isSignup}
          inert={isSignup ? true : undefined}
          className={`relative z-10 flex flex-col justify-center items-center p-10 xl:p-14 gp-auth-layer ${
            !isSignup
              ? 'opacity-100 translate-x-0 pointer-events-auto'
              : 'opacity-0 translate-x-6 pointer-events-none select-none'
          }`}
        >
          <div className="w-full max-w-md space-y-6">
            <div className="flex items-center justify-between">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#4A5D75] hover:text-[#0E3864] transition-colors font-heading"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Retour à l&apos;accueil</span>
              </Link>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0E3864]/70 font-heading">
                Espace membre
              </span>
            </div>

            <LoginFormCard
              idPrefix="desktop-login"
              onSwitchToSignup={() => switchMode('signup')}
            />
          </div>
        </section>

        {/* SLIDING NAVY BRAND OVERLAY PANEL (GPU translate3d 0% <-> 100%) */}
        <aside
          className="gp-auth-overlay absolute inset-y-0 left-0 w-1/2 z-20 bg-[#0E3864] text-white p-12 xl:p-16 flex flex-col justify-between overflow-hidden shadow-2xl"
          style={{
            transform: isSignup ? 'translate3d(100%, 0, 0)' : 'translate3d(0%, 0, 0)',
          }}
        >
          <BrandMotifPattern variant="white" opacity={0.028} size="480px" />

          {/* Dynamic 6px GoRéparr Orange seam always facing the active form */}
          <span
            aria-hidden="true"
            className={`absolute inset-y-0 right-0 w-[6px] bg-[#FD6D00] transition-opacity duration-300 ${
              isSignup ? 'opacity-0' : 'opacity-100'
            }`}
          />
          <span
            aria-hidden="true"
            className={`absolute inset-y-0 left-0 w-[6px] bg-[#FD6D00] transition-opacity duration-300 ${
              isSignup ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Top Logo */}
          <div className="relative z-10 flex items-center justify-between">
            <Link to="/" className="inline-flex items-center group">
              <img
                src={logoLightImg}
                alt="GoRéparr"
                className="h-14 w-auto object-contain group-hover:scale-[1.03] transition-transform"
              />
            </Link>
          </div>

          {/* Middle Crossfading Brand Panel Content */}
          <div className="relative z-10 flex-1 flex items-center my-8">
            {/* LOGIN SIDE CONTENT (when panel sits on the left) */}
            <div
              aria-hidden={isSignup}
              inert={isSignup ? true : undefined}
              className={`w-full max-w-md space-y-6 gp-auth-layer ${
                !isSignup
                  ? 'relative opacity-100 translate-x-0 pointer-events-auto'
                  : 'absolute inset-0 flex flex-col justify-center opacity-0 -translate-x-8 pointer-events-none select-none'
              }`}
            >
              <div className="space-y-3">
                <h2 className="text-4xl font-black text-white leading-[1.08] tracking-[-0.025em] font-heading">
                  Votre espace <span className="text-[#FD6D00]">dépannage &amp; suivi</span> au
                  Bénin.
                </h2>
                <p className="text-sm xl:text-base text-white/80 leading-relaxed font-medium">
                  Retrouvez vos commandes en direct, téléchargez vos factures PDF certifiées et
                  gérez vos interventions en toute sérénité.
                </p>
              </div>

              <ul className="space-y-3 pt-1 text-sm font-semibold text-white/90">
                <li className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4 text-[#FD6D00]" />
                  </span>
                  <span>Artisans certifiés et identité vérifiée</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4 text-[#FD6D00]" />
                  </span>
                  <span>Dispatch express en moins de 30 minutes</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4 text-[#FD6D00]" />
                  </span>
                  <span>Factures PDF &amp; paiements Mobile Money sécurisés</span>
                </li>
              </ul>

              {/* Sliding Toggle CTA */}
              <div className="pt-4 border-t border-white/15 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-white/60 font-heading">
                    Nouveau sur GoRéparr ?
                  </p>
                  <p className="text-sm font-semibold text-white/90">
                    Créez votre compte en 2 min.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="group shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-[#FD6D00] border border-white/25 hover:border-[#FD6D00] text-white font-extrabold text-sm transition-colors font-heading"
                >
                  <span>Inscription</span>
                  <ArrowRight className="w-4 h-4 gp-anim-arrow" />
                </button>
              </div>
            </div>

            {/* SIGNUP SIDE CONTENT (when panel sits on the right) */}
            <div
              aria-hidden={!isSignup}
              inert={!isSignup ? true : undefined}
              className={`w-full max-w-md space-y-7 gp-auth-layer ${
                isSignup
                  ? 'relative opacity-100 translate-x-0 pointer-events-auto'
                  : 'absolute inset-0 flex flex-col justify-center opacity-0 translate-x-8 pointer-events-none select-none'
              }`}
            >
              <div className="space-y-3">
                <h2 className="text-3xl xl:text-4xl font-black text-white leading-[1.08] tracking-[-0.025em] font-heading">
                  Rejoignez <span className="text-[#FD6D00]">GoRéparr</span> en 2 minutes.
                </h2>
                <p className="text-sm text-white/80 leading-relaxed font-medium">
                  Créez votre compte gratuit pour commander un artisan certifié, suivre vos
                  interventions et télécharger vos factures PDF.
                </p>
              </div>

              {/* Vertical Step Tracker synced live with SignupFormCard */}
              <ol className="space-y-3.5">
                {SIGNUP_STEPS.map((item) => {
                  const done = signupStep > item.num || signupSuccess
                  const active = signupStep === item.num && !signupSuccess
                  return (
                    <li key={item.num} className="flex items-start gap-3.5">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 transition-colors font-heading tabular-nums ${
                          done
                            ? 'bg-emerald-500 text-white'
                            : active
                            ? 'bg-[#FD6D00] text-white shadow-sm'
                            : 'bg-white/10 text-white/60 border border-white/15'
                        }`}
                      >
                        {done ? <Check className="w-4 h-4" /> : `0${item.num}`}
                      </div>
                      <div>
                        <p
                          className={`text-sm font-extrabold font-heading ${
                            active || done ? 'text-white' : 'text-white/60'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="text-xs text-white/65 font-medium">{item.subtitle}</p>
                      </div>
                    </li>
                  )
                })}
              </ol>

              {/* Sliding Toggle CTA back to Login */}
              <div className="pt-4 border-t border-white/15 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-white/60 font-heading">
                    Déjà inscrit ?
                  </p>
                  <p className="text-sm font-semibold text-white/90">
                    Accédez directement à votre espace.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="group shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-[#FD6D00] border border-white/25 hover:border-[#FD6D00] text-white font-extrabold text-sm transition-colors font-heading"
                >
                  <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
                  <span>Connexion</span>
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Copyright */}
          <p className="relative z-10 text-xs text-white/60 font-medium">
            © 2026 GoRéparr Bénin · Cotonou, Abomey-Calavi &amp; Porto-Novo
          </p>
        </aside>
      </div>

      {/* ==================== MOBILE / TABLET SINGLE-COLUMN PORTAL (< lg) ==================== */}
      <main className="lg:hidden min-h-[100svh] flex flex-col justify-center items-center p-4 sm:p-8">
        <div className="w-full max-w-lg space-y-5">
          {/* Top Bar */}
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#4A5D75] hover:text-[#0E3864] transition-colors font-heading"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Retour à l&apos;accueil</span>
            </Link>
            <Link to="/">
              <img src={logoImg} alt="GoRéparr" className="h-9 w-auto object-contain" />
            </Link>
          </div>

          {/* Animated Segmented Pill Switch (Connexion | Inscription) */}
          <div
            role="tablist"
            aria-label="Choisir Connexion ou Inscription"
            className="relative grid grid-cols-2 p-1 rounded-2xl bg-[#0E3864] shadow-sm"
          >
            <span
              aria-hidden="true"
              className="gp-auth-pill absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-xl bg-[#FD6D00] shadow-sm"
              style={{
                transform: isSignup ? 'translate3d(100%, 0, 0)' : 'translate3d(0%, 0, 0)',
              }}
            />
            <button
              type="button"
              role="tab"
              aria-selected={!isSignup}
              onClick={() => switchMode('login')}
              className={`relative z-10 py-2.5 text-xs sm:text-sm font-extrabold font-heading rounded-xl transition-colors ${
                !isSignup ? 'text-white' : 'text-white/75 hover:text-white'
              }`}
            >
              Connexion
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isSignup}
              onClick={() => switchMode('signup')}
              className={`relative z-10 py-2.5 text-xs sm:text-sm font-extrabold font-heading rounded-xl transition-colors ${
                isSignup ? 'text-white' : 'text-white/75 hover:text-white'
              }`}
            >
              Inscription
            </button>
          </div>

          {/* Only mount active form on mobile (zero off-screen nodes) */}
          {isSignup ? (
            <SignupFormCard
              step={signupStep}
              setStep={setSignupStep}
              showSuccess={signupSuccess}
              setShowSuccess={setSignupSuccess}
              onSwitchToLogin={() => switchMode('login')}
            />
          ) : (
            <LoginFormCard
              idPrefix="mobile-login"
              onSwitchToSignup={() => switchMode('signup')}
            />
          )}
        </div>
      </main>
    </div>
  )
}
