import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected render error' };
  }

  componentDidCatch(error) {
    if (this.props.onError) this.props.onError(error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-screen flex items-center justify-center p-6"
          style={{ background: 'var(--bg-app)', color: 'var(--text-primary)' }}
        >
          <div
            className="max-w-md w-full rounded-xl p-5 space-y-3"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
          >
            <h2 className="text-sm font-semibold">CodeFix recovered from a render error</h2>
            <p className="text-xs font-code break-words" style={{ color: 'var(--diff-del-text)' }}>
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-3 py-1.5 rounded-md text-xs font-medium text-white cursor-pointer"
              style={{ background: 'var(--accent)' }}
            >
              Reset Workbench
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}