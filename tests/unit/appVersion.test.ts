import { describe, expect, it } from 'vitest';
import changelog from '../../CHANGELOG.md?raw';
import packageText from '../../package.json?raw';

describe('release notes', () => {
  it('has a CHANGELOG entry for the version in package.json', () => {
    const packageVersion = (JSON.parse(packageText) as { version: string }).version;
    const newest = /^## (\d+\.\d+\.\d+(?:-[0-9a-z.]+)?)/m.exec(changelog)?.[1];
    expect(newest).toBe(packageVersion);
  });
});
