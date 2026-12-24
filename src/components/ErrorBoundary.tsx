import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('MitraDesk ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let displayMsg = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string };
        if (parsed.error) {
          displayMsg = parsed.error.includes('Quota exceeded')
            ? 'Daily database quota exceeded. Quota resets tomorrow (midnight Pacific).'
            : `Sync error (${parsed.operationType || 'data'}): ${parsed.error}`;
        }
      } catch {
        // Keep plain string message
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 text-center">
            <h1 className="text-lg font-bold text-slate-900">कुछ तकनीकी त्रुटि आई है / Something went wrong</h1>
            <p className="mt-2 text-sm text-slate-600 break-words">{displayMsg}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 min-h-[44px] w-full rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
            >
              ऐप दोबारा खोलें / Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
