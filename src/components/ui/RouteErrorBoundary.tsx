import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Home, Mail, RotateCcw } from 'lucide-react';
import { BRAND_INFO } from '../../data/homepageData';
import { BrandLogo } from './BrandLogo';

interface RouteErrorBoundaryProps {
  children: ReactNode;
  resetKey?: string;
  onNavigateHome?: () => void;
}

interface RouteErrorBoundaryState {
  hasError: boolean;
}

export class RouteErrorBoundary extends Component<
  RouteErrorBoundaryProps,
  RouteErrorBoundaryState
> {
  state: RouteErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): RouteErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Graceful client recovery UI without exposing internal stack traces
  }

  componentDidUpdate(prevProps: RouteErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleReturnHome = () => {
    this.setState({ hasError: false });
    if (this.props.onNavigateHome) {
      this.props.onNavigateHome();
      return;
    }
    window.location.assign('/');
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <section
        role="alert"
        aria-labelledby="wpc-error-boundary-heading"
        className="py-20 lg:py-28 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-3xl mx-auto px-6">
          <div className="rounded-3xl border border-[#dde6eb] bg-white p-8 sm:p-10 shadow-[0_18px_42px_-26px_rgba(0,59,79,0.18)] space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div className="inline-flex items-center gap-2.5">
                <BrandLogo size={36} surface="light" />
                <span className="font-display text-base font-semibold tracking-tight text-[#003b4f]">
                  {BRAND_INFO.name}
                </span>
              </div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#f2f7f9] border border-[#dde6eb] text-[#00749c]">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
                Temporary Display Error
              </p>
              <h1
                id="wpc-error-boundary-heading"
                className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#003b4f]"
              >
                Something interrupted loading this section.
              </h1>
              <p className="text-sm sm:text-base text-[#2e2e2e] leading-relaxed">
                You can reload the current page, return to the WPCarePoint homepage,
                or email our UK engineering team directly.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] rounded-full bg-[#00749c] hover:bg-[#00b2d4] text-white hover:text-[#003b4f] px-5.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reload Page</span>
              </button>

              <button
                type="button"
                onClick={this.handleReturnHome}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] rounded-full bg-white text-[#003b4f] border border-[#b9ccd6] hover:border-[#00749c] hover:bg-[#f7f9fa] px-5.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Return to Homepage</span>
              </button>

              <a
                href={`mailto:${BRAND_INFO.email}?subject=${encodeURIComponent(
                  'Website Technical Support Enquiry'
                )}`}
                className="inline-flex items-center gap-2 min-h-[44px] px-3 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
              >
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{BRAND_INFO.email}</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    );
  }
}
