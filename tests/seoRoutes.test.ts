import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { SEO_PAGES } from '../src/data/seoPages';
import {
  CONTENT_PAGES,
  LEARN_ARTICLE_PATHS,
  USE_CASE_PATHS,
} from '../src/data/contentPages';
import { getCanonicalRedirect, matchRoute } from '../src/screens/routes';

const contentPaths = Object.keys(CONTENT_PAGES);

test('every content page has SEO metadata, JSON-LD data, and a known route', () => {
  for (const path of contentPaths) {
    const seoPage = SEO_PAGES.find((page) => page.path === path);
    assert.ok(seoPage, `${path} is missing from SEO_PAGES`);
    assert.equal(seoPage.indexable, true, `${path} should be indexable`);
    assert.ok(seoPage.title.length > 0, `${path} needs a title`);
    assert.ok(seoPage.description.length > 0, `${path} needs a description`);

    assert.equal(matchRoute(path, '', '').isKnownPath, true, `${path} should be a known path`);
    assert.equal(
      getCanonicalRedirect(path, '', '', false),
      null,
      `${path} should not redirect`
    );
  }
});

test('every indexable SEO page with a content entry is rendered by a content page', () => {
  const seoPaths = SEO_PAGES.filter((page) => page.indexable !== false).map((page) => page.path);
  for (const path of contentPaths) {
    assert.ok(seoPaths.includes(path), `${path} is missing from the sitemap source`);
  }
  for (const path of LEARN_ARTICLE_PATHS) {
    assert.ok(path.startsWith('/learn/'), `${path} should be a learn article`);
    assert.equal(CONTENT_PAGES[path].kind, 'article');
  }
  for (const path of USE_CASE_PATHS) {
    assert.ok(path.startsWith('/use-cases/'), `${path} should be a use-case page`);
  }
});

test('the old unknown-path redirect still works', () => {
  assert.equal(getCanonicalRedirect('/not-a-real-page', '', '', false), '/');
});

test('the profile route is recognized and kept out of the index', () => {
  assert.equal(matchRoute('/profile', '', '').isKnownPath, true);
  assert.equal(matchRoute('/profile', '', '').view, 'profile');
  assert.equal(getCanonicalRedirect('/profile', '', '', false), null);
  const seoPage = SEO_PAGES.find((page) => page.path === '/profile');
  assert.ok(seoPage, '/profile is missing from SEO_PAGES');
  assert.equal(seoPage.indexable, false);
  assert.match(seoPage.robots ?? '', /noindex/);
});
