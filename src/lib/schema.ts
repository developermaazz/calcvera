/**
 * Shared JSON-LD nodes for the site's publisher and author, so every page names them the same way.
 * Google doesn't follow an @id to another page, so references keep the name and url inline as well.
 */
import { SITE } from '../config/site';

export const WEBSITE_ID = `${SITE.url}/#website`;
export const ORGANIZATION_ID = `${SITE.url}/#organization`;
export const PERSON_ID = `${SITE.url}/about/#person`;

/** The site owner, described in full on /about/. */
export const personNode = (): Record<string, unknown> => ({
  '@type': 'Person',
  '@id': PERSON_ID,
  name: SITE.owner,
  url: `${SITE.url}/about/`,
  worksFor: { '@id': ORGANIZATION_ID },
});

export const organizationNode = (): Record<string, unknown> => ({
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: SITE.name,
  url: SITE.url + '/',
  email: SITE.email,
  logo: { '@type': 'ImageObject', '@id': `${SITE.url}/#logo`, url: `${SITE.url}/icon-512.png`, width: 512, height: 512 },
  founder: { '@type': 'Person', '@id': PERSON_ID, name: SITE.owner, url: `${SITE.url}/about/` },
});

/** Short references for use inside another page's node. */
export const authorRef = () => ({ '@type': 'Person', '@id': PERSON_ID, name: SITE.owner, url: `${SITE.url}/about/` });
export const publisherRef = () => ({
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: SITE.name,
  url: SITE.url + '/',
  logo: { '@type': 'ImageObject', url: `${SITE.url}/icon-512.png`, width: 512, height: 512 },
});
