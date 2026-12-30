import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { getCanonicalRedirect, matchRoute } from '../src/screens/routes';

for (const pathname of [
  '/admin',
  '/admin/simulations',
  '/admin/users',
  '/admin/access',
]) {
  test(`${pathname} resolves as an admin page without redirecting`, () => {
    assert.equal(matchRoute(pathname, '', '').view, 'admin');
    assert.equal(matchRoute(pathname, '', '').isKnownPath, true);
    assert.equal(getCanonicalRedirect(pathname, '', '', false), null);
  });
}

test('unknown admin URLs still redirect to the home page', () => {
  assert.equal(getCanonicalRedirect('/admin/not-a-page', '', '', false), '/');
});
