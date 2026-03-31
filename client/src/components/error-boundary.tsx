import { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: false };
  }

  componentDidCatch(error: Error) {
    if (error.message?.includes("insertBefore")) {
      window.location.href = "/";
    }
  }

  render() {
    return this.props.children;
  }
}
