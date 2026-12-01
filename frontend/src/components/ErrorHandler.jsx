import React from 'react';

class ErrorHandler extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Application error caught by ErrorBoundary:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    // Message banner mode: show a dismissible alert when a message prop is given
    if (this.props.message) {
      return (
        <div className="alert alert-error" role="alert">
          <span>{this.props.message}</span>
          {this.props.onDismiss && (
            <button
              className="alert-dismiss"
              aria-label="Dismiss error"
              onClick={this.props.onDismiss}
            >
              &times;
            </button>
          )}
        </div>
      );
    }

    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <div className="error-boundary-card">
            <h1>Something went wrong</h1>
            <p>{this.state.error?.message || 'An unexpected error occurred.'}</p>
            <div className="error-boundary-actions">
              <button className="btn btn-primary" onClick={this.handleReset}>
                Try Again
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => window.location.reload()}
              >
                Reload App
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorHandler;