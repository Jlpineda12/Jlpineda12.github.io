// sitemap.xml: the two home pages (Spanish and English), each listing the other as its translation.
import { homeUrl, type Lang } from '../i18n';

export const prerender = true;

export function GET({ site }: { site?: URL }) {
  const langs: Lang[] = ['es', 'en'];
  const url = (l: Lang) => new URL(homeUrl(l), site).href;
  const today = new Date().toISOString().slice(0, 10);
  const alts = langs.map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${url(l)}"/>`).join('\n');
  const body = langs
    .map(
      (l) => `  <url>
    <loc>${url(l)}</loc>
    <lastmod>${today}</lastmod>
${alts}
    <xhtml:link rel="alternate" hreflang="x-default" href="${url('es')}"/>
  </url>`,
    )
    .join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${body}
</urlset>
`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
}
