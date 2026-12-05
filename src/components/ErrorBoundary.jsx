import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, showDetails: false };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("ErrorBoundary caught an error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{
                    minHeight: '100vh',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'system-ui, -apple-system, sans-serif',
                    background: '#FAF9F6',
                    color: '#1E1C19',
                    padding: '2rem',
                    textAlign: 'center'
                }}>
                    <div style={{
                        maxWidth: '560px',
                        width: '100%',
                        background: 'white',
                        padding: '2.5rem',
                        borderRadius: '16px',
                        boxShadow: '0 10px 25px rgba(0,0,0,0.08)',
                        border: '1px solid #F3F1EC'
                    }}>
                        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🏫</div>
                        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.75rem', color: '#2E2B27' }}>
                            ACS School & College
                        </h2>
                        <p style={{ color: '#7A746A', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
                            We encountered an issue while loading the application.
                        </p>
                        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '1rem' }}>
                            <button
                                onClick={() => {
                                    localStorage.clear();
                                    window.location.reload();
                                }}
                                style={{
                                    background: '#6E9580',
                                    color: 'white',
                                    border: 'none',
                                    padding: '0.75rem 1.75rem',
                                    borderRadius: '8px',
                                    fontWeight: 700,
                                    fontSize: '0.95rem',
                                    cursor: 'pointer',
                                    boxShadow: '0 4px 12px rgba(110, 149, 128,0.25)'
                                }}
                            >
                                🔄 Reload Page
                            </button>
                            <button
                                onClick={() => this.setState({ showDetails: !this.state.showDetails })}
                                style={{
                                    background: '#FAF9F6',
                                    color: '#5C574F',
                                    border: '1px solid #E7E3DA',
                                    padding: '0.75rem 1.25rem',
                                    borderRadius: '8px',
                                    fontWeight: 600,
                                    fontSize: '0.9rem',
                                    cursor: 'pointer'
                                }}
                            >
                                {this.state.showDetails ? 'Hide Error Details' : 'View Error Details'}
                            </button>
                        </div>
                        {this.state.showDetails && this.state.error && (
                            <div style={{
                                marginTop: '1.5rem',
                                padding: '1rem',
                                background: '#FAF9F6',
                                border: '1px solid #F5DEDA',
                                borderRadius: '8px',
                                textAlign: 'left',
                                overflowX: 'auto'
                            }}>
                                <p style={{ color: '#9C3A31', fontWeight: 700, fontSize: '0.85rem', margin: '0 0 0.5rem' }}>
                                    {String(this.state.error?.message || this.state.error)}
                                </p>
                                {this.state.error?.stack && (
                                    <pre style={{ fontSize: '0.75rem', color: '#7F2F28', margin: 0, whiteSpace: 'pre-wrap' }}>
                                        {this.state.error.stack}
                                    </pre>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
