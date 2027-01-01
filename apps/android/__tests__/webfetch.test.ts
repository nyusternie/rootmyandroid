/**
 * apps/android/__tests__/webfetch.test.ts — the web_fetch pure core:
 * the host parse, the SSRF URL guard, the HTML → text reduction and the
 * result formatting.
 *
 * @format
 */

import {
  fetchHost,
  formatFetchResult,
  htmlToText,
  isFetchableUrl,
  WEB_FETCH_MAX_CHARS,
} from '../webfetch';

describe('fetchHost', () => {
  it('parses http/https hosts (port and userinfo stripped)', () => {
    expect(fetchHost('https://example.com/a?b=1')).toBe('example.com');
    expect(fetchHost('http://user:pw@example.com:8080/x')).toBe('example.com');
    expect(fetchHost('https://[::1]:8399/x')).toBe('::1');
  });

  it('returns null for non-http(s) URLs', () => {
    expect(fetchHost('ftp://example.com')).toBeNull();
    expect(fetchHost('file:///etc/passwd')).toBeNull();
    expect(fetchHost('not a url')).toBeNull();
  });
});

describe('isFetchableUrl', () => {
  it('allows public http(s) URLs', () => {
    expect(isFetchableUrl('https://example.com/')).toBe(true);
    expect(isFetchableUrl('http://docs.example.org/page')).toBe(true);
    expect(isFetchableUrl('https://8.8.8.8/')).toBe(true);
  });

  it('refuses loopback, private, link-local and local names', () => {
    expect(isFetchableUrl('http://127.0.0.1:8399/completion')).toBe(false);
    expect(isFetchableUrl('http://localhost:8399/health')).toBe(false);
    expect(isFetchableUrl('http://[::1]:8399/')).toBe(false);
    expect(isFetchableUrl('http://10.0.0.5/')).toBe(false);
    expect(isFetchableUrl('http://192.168.1.1/')).toBe(false);
    expect(isFetchableUrl('http://172.16.0.1/')).toBe(false);
    expect(isFetchableUrl('http://172.31.255.1/')).toBe(false);
    expect(isFetchableUrl('http://169.254.1.1/')).toBe(false);
    expect(isFetchableUrl('http://0.0.0.0/')).toBe(false);
    expect(isFetchableUrl('http://printer.local/')).toBe(false);
    expect(isFetchableUrl('http://service.internal/')).toBe(false);
    expect(isFetchableUrl('http://box.localhost/')).toBe(false);
  });

  it('refuses non-http schemes', () => {
    expect(isFetchableUrl('file:///etc/passwd')).toBe(false);
    expect(isFetchableUrl('javascript:alert(1)')).toBe(false);
  });
});

describe('htmlToText', () => {
  it('strips scripts, styles, comments and tags and decodes entities', () => {
    const html =
      '<html><head><style>body{color:red}</style><script>alert(1)</script></head>' +
      '<body><!-- note --><h1>Hello &amp; welcome</h1><p>Line&nbsp;one</p></body></html>';
    expect(htmlToText(html)).toBe('Hello & welcome Line one');
  });
});

describe('formatFetchResult', () => {
  it('caps the text and prefixes the URL', () => {
    const out = formatFetchResult('https://example.com/', `<p>${'a'.repeat(5000)}</p>`);
    expect(out.startsWith('https://example.com/ → ')).toBe(true);
    expect(out.length).toBe('https://example.com/ → '.length + WEB_FETCH_MAX_CHARS);
  });
});
