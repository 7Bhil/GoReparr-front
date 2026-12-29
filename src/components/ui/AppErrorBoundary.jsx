import { Component } from 'react'

export default class AppErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    console.error('[GoRéparr UI] Erreur de rendu interceptée:', error)
  }

  handleReload = () => {
    try {
      sessionStorage.removeItem('goreparr_chunk_reload_at')
    } catch {
      // ignore
    }
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', background: '#0E3864', color: '#fff', fontFamily: 'system-ui, sans-serif', textAlign: 'center' }}>
          <div style={{ maxWidth: 420, space: 12 }}>
            <h1 style={{ fontSize: '1.35rem', fontWeight: 900, marginBottom: '.75rem' }}>Une erreur d&apos;affichage est survenue</h1>
            <p style={{ fontSize: '.875rem', opacity: 0.85, marginBottom: '1.25rem' }}>
              Rechargez la page pour récupérer la dernière version de GoRéparr.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              style={{ padding: '.75rem 1.25rem', borderRadius: 14, border: 0, background: '#FD6D00', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
            >
              Recharger la page
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
