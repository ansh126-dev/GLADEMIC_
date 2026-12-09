import React from 'react';

interface FirebaseErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  FirebaseErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): FirebaseErrorBoundaryState {
    let display = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(display) as { error?: string; operationType?: string; path?: string };
      if (parsed && parsed.error) {
        display = `Database ${parsed.operationType || 'operation'} failed (${parsed.path || 'record'}): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: display };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F1EBDD] dark:bg-[#0B1426] text-[#29364A] dark:text-[#F2F5FA] p-6">
          <div className="glademic-card glademic-card-primary max-w-md w-full border rounded-2xl p-6 shadow-md flex flex-col gap-4 text-center">
            <h1 className="font-display font-bold text-xl text-white dark:text-[#F2F5FA]">
              Something went wrong
            </h1>
            <p className="font-body text-sm text-[#DCE5F2] dark:text-[#BAC8D9] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 rounded-xl bg-[#7CA9DB] hover:bg-[#A9C6E5] text-[#172D50] dark:bg-[#76A9E0] dark:hover:bg-[#A6C8EF] dark:text-[#0B1426] font-label text-sm font-semibold transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
