'use client';

export default function TenantError({reset}:{error:Error&{digest?:string};reset:()=>void}) {
  return <main className="enterprise-error" role="alert"><section className="enterprise-error-card">
    <p className="enterprise-error-code">KAIZEN-TENANT-UI</p><h1>Something went wrong</h1>
    <p>The tenant workspace could not be displayed.</p><button className="primary" onClick={()=>reset()}>Try again</button>
  </section></main>;
}
