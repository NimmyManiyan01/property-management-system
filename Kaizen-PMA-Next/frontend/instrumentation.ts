/**
 * The development server builds a page the first time it is opened, which makes that click slow.
 * Opening the public pages once at start-up, one at a time, moves the wait away from the visitor.
 * Production builds do not need this.
 */
const pages = ['/', '/login', '/properties', '/properties/downtown', '/contact', '/about', '/add-property', '/add-property/owner', '/solutions/property-owners', '/maintenance-provider', '/forgot-password', '/privacy', '/terms'];

export function register() {
  if (process.env.NODE_ENV !== 'development' || process.env.NEXT_RUNTIME !== 'nodejs') return;
  const origin = `http://127.0.0.1:${process.env.PORT || 3100}`;
  setTimeout(async () => {
    for (const page of pages) await fetch(origin + page).then(response => response.text()).catch(() => undefined);
  }, 2000);
}
