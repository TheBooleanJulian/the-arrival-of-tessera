import { describe, expect, it } from 'vitest';
import changelog from '../../CHANGELOG.md?raw';
import packageText from '../../package.json?raw';
import newsText from '../../public/news.json?raw';

const packageVersion = (JSON.parse(packageText) as { version: string }).version;

/** The version a heading starts with, such as "0.3.0-alpha.1 (unreleased)". Null for any other text. */
function versionOf(heading: string | undefined): string | null {
  return /^(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)(?=\s|$)/.exec(heading ?? '')?.[1] ?? null;
}

describe('release notes', () => {
  it('has the version in package.json as the first CHANGELOG entry', () => {
    // The first level-two heading, whatever it says. "Unreleased" on top fails rather than being skipped.
    const firstHeading = /^## +(.+)$/m.exec(changelog)?.[1]?.trim();
    expect(versionOf(firstHeading)).toBe(packageVersion);
  });

  it('has the version in package.json as the newest release in the news', () => {
    const news = JSON.parse(newsText) as { entries: { type: string; version?: string }[] };
    expect(news.entries.find((entry) => entry.type === 'release')?.version).toBe(packageVersion);
  });
});
