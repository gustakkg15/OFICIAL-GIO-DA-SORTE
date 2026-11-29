import React from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Ocorreu um erro inesperado na interface.',
    };
  }

  componentDidCatch(error: Error, _info: React.ErrorInfo): void {
    console.error('[GIO DA SORTE] UI render error:', error?.name || 'Error');
  }

  handleReload = () => {
    window.location.reload();
  };

  handleResetState = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] gio-ambient-canvas text-gio-text-primary flex items-center justify-center p-4">
          <div className="gio-glass-panel-blue max-w-md w-full rounded-[26px] p-6 sm:p-8 text-center space-y-5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/18 border border-rose-400/45 flex items-center justify-center text-rose-300 shadow-[0_0_24px_rgba(244,63,94,0.28)]">
              <ShieldAlert className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h1 className="font-display font-extrabold text-xl text-white">
                Algo saiu fora do esperado
              </h1>
              <p className="text-xs sm:text-sm text-gio-text-secondary leading-relaxed">
                Seus dados salvos localmente e na nuvem continuam protegidos. Recarregue a mesa de sorteios para continuar normalmente.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-full gio-btn-hero-cta text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer gio-transition"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Recarregar Aplicativo</span>
              </button>
              <button
                type="button"
                onClick={this.handleResetState}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-gio-text-secondary hover:text-white cursor-pointer gio-transition"
              >
                Tentar continuar
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
