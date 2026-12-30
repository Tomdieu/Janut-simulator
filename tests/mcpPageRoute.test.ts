import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { SEO_PAGES } from '../src/data/seoPages';
import { getCanonicalRedirect, matchRoute } from '../src/screens/routes';

test('the public MCP setup page has a canonical, indexable route', () => {
  assert.deepEqual(matchRoute('/mcp', '', ''), {
    view: 'mcp',
    sceneId: null,
    isKnownPath: true,
    isSimulator: false,
  });
  assert.equal(getCanonicalRedirect('/mcp', '', '', false), null);
  assert.equal(SEO_PAGES.find((page) => page.path === '/mcp')?.indexable, true);
});
