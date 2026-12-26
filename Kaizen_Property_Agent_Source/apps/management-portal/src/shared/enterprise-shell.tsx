'use client';

import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react';

type Props={children:ReactNode;moduleName?:string};
type State={error:Error|null;eventId:string};

export class EnterpriseErrorBoundary extends Component<Props,State> {
  state:State={error:null,eventId:''};
  static getDerivedStateFromError(error:Error):State {
    return {error,eventId:`ERR-${Date.now().toString(36).toUpperCase()}`};
  }
  componentDidCatch(error:Error,info:ErrorInfo) {
    // Keep diagnostics local until an approved observability endpoint is wired.
    console.error('[Kaizen UI error]',{error,componentStack:info.componentStack});
  }
  render() {
    if (!this.state.error) return this.props.children;
    return <main className="enterprise-error" role="alert" dir="ltr">
      <section className="enterprise-error-card">
        <p className="enterprise-error-code">{this.state.eventId}</p>
        <h1>Something went wrong</h1>
        <p>The {this.props.moduleName??'workspace'} could not display this view. Your work has not been submitted.</p>
        <div className="enterprise-error-actions">
          <button className="primary" onClick={()=>window.location.reload()}>Reload workspace</button>
          <button onClick={()=>window.location.assign('/')}>Return to home</button>
        </div>
      </section>
    </main>;
  }
}

export function EnterpriseShell({children,moduleName}:Props) {
  return <EnterpriseErrorBoundary moduleName={moduleName}>
    <a className="enterprise-skip-link" href="#main-workspace">Skip to main content</a>
    <RuntimeStatus />
    {children}
  </EnterpriseErrorBoundary>;
}

function RuntimeStatus() {
  const [online,setOnline]=useState(true);
  useEffect(()=>{
    const update=()=>setOnline(navigator.onLine);
    update(); window.addEventListener('online',update); window.addEventListener('offline',update);
    return ()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update);};
  },[]);
  return <div className={'enterprise-runtime-status '+(online?'online':'offline')} role="status" aria-live="polite">
    {online?'':'Offline — changes cannot be submitted until the connection returns.'}
  </div>;
}
