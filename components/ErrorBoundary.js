"use client";

import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error("[ErrorBoundary]", error, info?.componentStack);
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ background: "color-mix(in srgb, var(--red) 10%, transparent)", border: "none", borderRadius: 20, padding: "20px 24px", margin: "12px 0" }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--red)", marginBottom: 8 }}>Rendering error</div>
          <pre style={{ fontSize: 12, color: "#f9a8d4", whiteSpace: "pre-wrap", wordBreak: "break-all" }}>{String(this.state.error)}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}
