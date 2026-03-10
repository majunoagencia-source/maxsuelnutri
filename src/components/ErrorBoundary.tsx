import { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[ErrorBoundary]", error, errorInfo);
  }

  handleRecover = async () => {
    try {
      if ("caches" in window) {
        const names = await caches.keys();
        await Promise.all(names.map((n) => caches.delete(n)));
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {
      // ignore
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          background: "#f5faf8",
          fontFamily: "system-ui, sans-serif",
          padding: "2rem",
          textAlign: "center",
        }}>
          <p style={{ fontSize: "1.25rem", color: "#333", marginBottom: "0.5rem" }}>
            😕 Algo deu errado
          </p>
          <p style={{ fontSize: "0.875rem", color: "#666", marginBottom: "1.5rem", maxWidth: "20rem" }}>
            Ocorreu um erro inesperado. Toque no botão abaixo para tentar recuperar.
          </p>
          <button
            onClick={this.handleRecover}
            style={{
              background: "#3a9e7e",
              color: "#fff",
              border: "none",
              padding: "0.75rem 1.5rem",
              borderRadius: "0.5rem",
              fontSize: "0.875rem",
              cursor: "pointer",
            }}
          >
            Recuperar app
          </button>
          {this.state.error && (
            <pre style={{
              marginTop: "1.5rem",
              fontSize: "0.7rem",
              color: "#999",
              maxWidth: "90vw",
              overflow: "auto",
              whiteSpace: "pre-wrap",
            }}>
              {this.state.error.message}
            </pre>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
