'use client';

import { useEffect } from 'react';

export default function GlobalError({reset}:{error:Error&{digest?:string};reset:()=>void}) {
  useEffect(()=>{ /* Next.js supplies the error to its own reporting pipeline. */ },[]);
  return <main className="enterprise-error" role="alert"><section className="enterprise-error-card">
    <p className="enterprise-error-code">KAIZEN-UI</p><h1>Something went wrong</h1>
    <p>We could not load this page safely.</p><button className="primary" onClick={()=>reset()}>Try again</button>
  </section></main>;
}
