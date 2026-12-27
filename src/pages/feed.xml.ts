/**
 * /feed.xml: the blog's RSS 2.0 feed, the newest posts first. It replaces
 * WordPress's /feed/, which listed posts only (never pages), and WordPress's
 * feed URLs redirect here (public/_redirects). Each item keeps the guid the
 * WordPress feed gave it, so readers that already have a post don't list it
 * again.
 *
 * Items carry a summary (the card image and the opening paragraph), not the
 * whole post as WordPress's did: the article reads best, with its ads, on
 * the site.
 */
import type { APIRoute } from 'astro';
import { excerpt, pageCards } from '@/lib/archive';
import { escapeXml, plainText, SITE_NAME, SITE_TAGLINE } from '@/lib/seo';
import { getAllEntries, getAllPosts } from '@/lib/wp';

/** WordPress's default ("Syndication feeds show the most recent"). */
const ITEMS = 10;

/** "2020-11-22T23:57:47" (UTC, no offset) → "Sun, 22 Nov 2020 23:57:47 GMT", the RFC 822 form RSS asks for. */
const rfc822 = (gmt: string) => new Date(`${gmt}Z`).toUTCString();

export const GET: APIRoute = async ({ site }) => {
  const [posts, entries] = await Promise.all([getAllPosts(), getAllEntries()]);
  const latest = posts.slice(0, ITEMS);
  const url = (path: string) => escapeXml(new URL(path, site).href);

  const items = latest.map((post) => {
    const image = pageCards([post.uri], entries)[0]?.image;
    const summary = [
      image ? `<p><img src="${escapeXml(new URL(image.src, site).href)}" alt="${escapeXml(image.alt)}" /></p>` : '',
      `<p>${escapeXml(excerpt(post, 300))}</p>`,
    ].join('');
    return [
      '<item>',
      `<title>${escapeXml(plainText(post.title))}</title>`,
      `<link>${url(post.uri)}</link>`,
      `<guid isPermaLink="false">${escapeXml(post.guid)}</guid>`,
      `<pubDate>${rfc822(post.dateGmt)}</pubDate>`,
      post.author ? `<dc:creator>${escapeXml(post.author)}</dc:creator>` : '',
      `<description>${escapeXml(summary)}</description>`,
      '</item>',
    ]
      .filter(Boolean)
      .join('\n');
  });

  const channel = [
    `<title>${escapeXml(SITE_NAME)}</title>`,
    `<atom:link href="${url('/feed.xml')}" rel="self" type="application/rss+xml" />`,
    `<link>${url('/')}</link>`,
    `<description>${escapeXml(SITE_TAGLINE)}</description>`,
    `<language>es</language>`,
    latest[0] ? `<lastBuildDate>${rfc822(latest[0].dateGmt)}</lastBuildDate>` : '',
    `<image><url>${url('/favicon-64.png')}</url><title>${escapeXml(SITE_NAME)}</title><link>${url('/')}</link><width>64</width><height>64</height></image>`,
    ...items,
  ].filter(Boolean);

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n${channel.join('\n')}\n</channel>\n</rss>\n`,
    { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } },
  );
};
