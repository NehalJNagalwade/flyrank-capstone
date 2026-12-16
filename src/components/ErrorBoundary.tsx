import React from "react";
import { AlertTriangle, MessageSquare, RotateCcw } from "lucide-react";

interface ErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string;
  onReturnToChats?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: "",
    };
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage:
        error.message || "An unexpected rendering error interrupted this view.",
    };
  }

  public componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: "" });
    }
  }

  private handleReloadView = (): void => {
    this.setState({ hasError: false, errorMessage: "" });
  };

  private handleReturnToChats = (): void => {
    this.setState({ hasError: false, errorMessage: "" });
    this.props.onReturnToChats?.();
  };

  public render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        aria-live="assertive"
        className="flex h-full min-h-0 w-full items-center justify-center bg-white p-6 dark:bg-black"
      >
        <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-neutral-50 p-6 text-center dark:border-[#262626] dark:bg-[#121212]">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-950 dark:border-[#262626] dark:bg-black dark:text-white">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-base font-bold text-neutral-950 dark:text-white">
            Something went wrong in this view
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            {this.state.errorMessage}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={this.handleReloadView}
              aria-label="Reload View"
              className="inline-flex items-center gap-1.5 rounded-full bg-neutral-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reload View</span>
            </button>
            {this.props.onReturnToChats && (
              <button
                type="button"
                onClick={this.handleReturnToChats}
                aria-label="Return to Chats"
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-950 transition-colors hover:bg-neutral-100 dark:border-[#262626] dark:bg-black dark:text-white dark:hover:bg-[#191919]"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Return to Chats</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}
