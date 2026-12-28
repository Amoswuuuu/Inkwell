import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const source = readFileSync(new URL('../../public/ui/counters.js', import.meta.url), 'utf8');

// Exercise the shipped script with controllable storage, timeout and vendor transport.
function openPage({ path = '/', cache = new Map(), snapshot, blocked = false, counterHost } = {}) {
  const nodes = new Map();
  class Element {
    dataset = {};
    style = {};
    textContent = '';
    setAttribute(name, value) { this[name] = value; }
    append(child) {
      child.parentElement = this;
      if (child.id) nodes.set(child.id, child);
    }
  }
  const outputs = (path === '/' ? ['site_pv', 'site_uv'] : ['page_pv']).map(key => {
    const unit = key === 'site_uv' ? '人' : '次';
    const el = new Element();
    el.dataset = { counter: key, unit, state: snapshot ? 'cached' : 'idle' };
    if (snapshot) el.textContent = snapshot[key] + ' ' + unit;
    return el;
  });
  const stamp = new Element();
  stamp.hidden = !snapshot;
  stamp.dataset.zone = 'Asia/Shanghai';
  stamp.dateTime = snapshot?.at ?? '';
  stamp.textContent = snapshot ? '截至 2025-01-02 08:00' : '';
  const scripts = [];
  const events = {};
  let timeout, refresh;
  const context = {
    location: new URL(path, 'https://example.org'),
    document: {
      currentScript: { dataset: { counterHost } },
      querySelectorAll: () => outputs,
      querySelector: () => stamp,
      createElement: () => new Element(),
      body: new Element(),
      head: { append: script => scripts.push(script) },
      scripts,
    },
    URL, HTMLScriptElement: Element,
    MutationObserver: class {
      constructor(fn) { refresh = fn; }
      observe() {}
      disconnect() {}
    },
    setTimeout(fn) { timeout = fn; return 1; },
    clearTimeout() { timeout = undefined; },
    addEventListener(name, fn) { events[name] = fn; },
    get localStorage() {
      if (blocked) throw new Error('Storage blocked');
      return { getItem: key => cache.get(key) ?? null, setItem: (key, value) => cache.set(key, value) };
    },
  };
  context.window = context;
  const run = () => runInNewContext(source, context);
  run();
  return {
    scripts, stamp, run,
    values: () => outputs.map(el => el.textContent),
    states: () => outputs.map(el => el.dataset.state),
    storage: key => events.storage({ key }),
    timeout: () => timeout?.(),
    fail() {
      const target = new Element();
      target.src = 'https://busuanzi.ibruce.info/busuanzi?jsonpCallback=example';
      events.error({ target });
    },
    respond(pv, uv, page = 1) {
      for (const [key, value] of Object.entries({ site_pv: pv, site_uv: uv, page_pv: page })) {
        nodes.get('busuanzi_value_' + key).textContent = String(value);
      }
      refresh();
    },
  };
}

const snapshot = { at: '2025-01-02T00:00:00Z', site_pv: 12, site_uv: 8 };

describe('Busuanzi availability', () => {
  it('keeps a configured site snapshot isolated from a preview host and its storage', () => {
    const cache = new Map();
    openPage({ cache, counterHost: 'example.org' }).respond(520, 98);
    const preview = openPage({ cache, snapshot, counterHost: 'blog.example.org' });
    expect(preview.values()).toEqual(['12 次', '8 人']);
    expect(preview.scripts).toHaveLength(0);
  });

  it('keeps the dated first-visit snapshot on a JSONP error, even with storage disabled', () => {
    const home = openPage({ snapshot, blocked: true });
    expect(home.values()).toEqual(['12 次', '8 人']);
    home.fail();
    home.timeout();
    expect(home.states()).toEqual(['cached', 'cached']);
    expect(home.values()).toEqual(['12 次', '8 人']);
    expect(home.stamp.hidden).toBe(false);
    expect(home.stamp.textContent).toContain('2025-01-02');
  });

  it('recovers on a late response, then reuses a fresher pair without recounting', () => {
    const cache = new Map();
    const home = openPage({ cache, snapshot });
    home.timeout();
    home.run();
    expect(home.scripts).toHaveLength(1);
    home.respond(42, 21);
    expect(home.states()).toEqual(['success', 'success']);
    expect(home.stamp.hidden).toBe(true);
    const next = openPage({ cache, snapshot });
    next.fail();
    expect(next.values()).toEqual(['42 次', '21 人']);
    expect(next.stamp.hidden).toBe(false);
    expect(next.stamp.textContent).toContain('截至');
    expect(Date.parse(next.stamp.dateTime)).toBeGreaterThan(Date.parse(snapshot.at));
  });

  it('rejects invalid pairs and never combines different samples', () => {
    const cache = new Map();
    openPage({ cache }).respond(45, 11);
    for (const pair of [[60, 'NaN'], [-1, 2], [1, 3], [1e20, 3]]) {
      const home = openPage({ cache });
      home.respond(...pair);
      home.timeout();
      expect(home.values()).toEqual(['45 次', '11 人']);
      expect(home.states()).toEqual(['cached', 'cached']);
    }
  });

  it('ignores corrupt, future or older browser records', () => {
    const cache = new Map();
    openPage({ cache }).respond(9, 6);
    expect(cache.size).toBe(1);
    for (const key of cache.keys()) {
      const saved = JSON.parse(cache.get(key));
      for (const raw of ['{', 'null', ...[0, Date.now() + 60000, Date.parse(snapshot.at) - 1]
        .map(at => JSON.stringify({ ...saved, at }))]) {
        cache.set(key, raw);
        const home = openPage({ cache, snapshot });
        home.fail();
        expect(home.values()).toEqual(['12 次', '8 人']);
      }
    }
  });

  it('can recover from a failed load when another tab receives valid site totals', () => {
    const cache = new Map();
    const home = openPage({ cache });
    home.fail();
    openPage({ cache, path: '/b/' }).respond(18, 5, 3);
    for (const key of cache.keys()) home.storage(key);
    expect(home.values()).toEqual(['18 次', '5 人']);
    expect(home.states()).toEqual(['cached', 'cached']);
    expect(home.stamp.hidden).toBe(false);
    expect(home.scripts).toHaveLength(1);
  });

  it('accepts live zero counts and degrades honestly when there is no history', () => {
    const home = openPage({ blocked: true });
    home.fail();
    expect(home.states()).toEqual(['error', 'error']);
    home.respond(0, 0);
    expect(home.values()).toEqual(['0 次', '0 人']);
    expect(home.stamp.hidden).toBe(true);
  });

  it('shares site totals across pages but keeps article counts scoped to their path', () => {
    const cache = new Map();
    openPage({ cache, path: '/a/' }).respond(40, 20, 7);
    const article = openPage({ cache, path: '/a/?from=rss#start' });
    article.fail();
    expect(article.values()).toEqual(['7 次']);
    expect(article.stamp.hidden).toBe(false);
    const other = openPage({ cache, path: '/b/' });
    other.timeout();
    expect(other.states()).toEqual(['error']);
    const home = openPage({ cache });
    home.fail();
    expect(home.values()).toEqual(['40 次', '20 人']);
  });
});
