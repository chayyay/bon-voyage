import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";

type BoundaryState = { error: Error | null };

class AppErrorBoundary extends React.Component<React.PropsWithChildren, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): BoundaryState {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Bon Voyage render error:", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return <FailureScreen error={this.state.error} />;
    }
    return this.props.children;
  }
}

function FailureScreen({ error }: { error: Error }) {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#e8e4dc", color: "#34312f", fontFamily: '"DM Sans", sans-serif' }}>
      <section style={{ width: "min(100%, 440px)", padding: 28, borderRadius: 24, background: "#fffdf8", boxShadow: "0 18px 55px #59483d1c" }}>
        <p style={{ margin: "0 0 10px", fontSize: 10, fontWeight: 700, letterSpacing: 2, color: "#e99a91" }}>BON VOYAGE</p>
        <h1 style={{ margin: "0 0 12px", fontFamily: '"DM Serif Display", Georgia, serif', fontWeight: 400, fontSize: 30 }}>Your travel journal hit a snag.</h1>
        <p style={{ margin: "0 0 18px", fontSize: 14, lineHeight: 1.6, color: "#796e69" }}>The app couldn't finish opening. Your saved trips have not been deleted.</p>
        <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: "0 0 20px", padding: 12, borderRadius: 12, background: "#f6f0e8", color: "#76514c", fontSize: 11 }}>{error.message}</pre>
        <button onClick={() => window.location.reload()} style={{ width: "100%", minHeight: 46, border: 0, borderRadius: 14, background: "#42586d", color: "white", fontWeight: 700, cursor: "pointer" }}>Try again</button>
      </section>
    </main>
  );
}

function LoadingScreen() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#e8e4dc", color: "#796e69", fontFamily: '"DM Sans", sans-serif', fontSize: 13 }}>
      Opening your travel journal…
    </main>
  );
}

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Bon Voyage could not find its root element.");

const root = ReactDOM.createRoot(rootElement);
root.render(<LoadingScreen />);

import("./App")
  .then(({ default: App }) => {
    root.render(
      <React.StrictMode>
        <AppErrorBoundary>
          <App />
        </AppErrorBoundary>
      </React.StrictMode>,
    );
  })
  .catch((error: unknown) => {
    console.error("Bon Voyage failed to load:", error);
    root.render(<FailureScreen error={error instanceof Error ? error : new Error(String(error))} />);
  });
