import { Component, type ReactNode } from "react";

interface MapErrorBoundaryProps {
  children: ReactNode;
  onError: () => void;
}

/** Renders nothing after an error and lets the parent switch layouts. */
export default class MapErrorBoundary extends Component<
  MapErrorBoundaryProps,
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.hasError ? null : this.props.children;
  }
}
