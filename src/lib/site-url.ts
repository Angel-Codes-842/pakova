const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const rawSiteUrl = configuredUrl || 'https://pakova.vercel.app';

export const siteUrl = rawSiteUrl
  ? new URL(rawSiteUrl.startsWith('http') ? rawSiteUrl : `https://${rawSiteUrl}`)
  : undefined;

if (siteUrl) {
  siteUrl.pathname = '/';
  siteUrl.search = '';
  siteUrl.hash = '';

  if (process.env.NODE_ENV === 'production' && siteUrl.protocol !== 'https:') {
    throw new Error('NEXT_PUBLIC_SITE_URL debe usar HTTPS en producción.');
  }
}
