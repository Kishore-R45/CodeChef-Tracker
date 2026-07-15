import { AlertTriangle, RefreshCcw } from 'lucide-react'
import { Component } from 'react'

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    console.error('Tracker error boundary caught:', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="error-screen">
          <AlertTriangle size={32} />
          <h2>Something went wrong while rendering the tracker.</h2>
          <button className="primary-button" type="button" onClick={() => window.location.reload()}>
            <RefreshCcw size={16} />
            Reload page
          </button>
        </section>
      )
    }

    return this.props.children
  }
}