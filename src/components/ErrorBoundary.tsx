import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/** Captures uncaught render/lazy-load errors and presents a recovery view. */
export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Erro inesperado na interface:", error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center text-white">
        <p className="text-xs uppercase tracking-[0.3em] text-primary">FOICE &amp; FILME</p>
        <h1 className="mt-3 text-2xl font-bold sm:text-3xl">Algo deu errado por aqui</h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-white/65">
          Não foi possível exibir esta página agora. Você pode recarregar ou voltar para o início.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-11 rounded-full bg-primary px-6 text-xs font-semibold text-white hover:bg-red-700"
          >
            Recarregar página
          </button>
          <a
            href="/"
            onClick={() => this.setState({ hasError: false })}
            className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-6 text-xs font-semibold text-white hover:bg-white/10"
          >
            Voltar ao início
          </a>
        </div>
      </main>
    );
  }
}
