'use client';

import { useEffect, useState } from 'react';
import type { FormEvent, MouseEvent } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

type SiteData = { address: string; title: string; html: string; authorName: string };
type Visit = { personName: string; address: string; at: string; via: string };
type SearchResult = { address: string; title: string; snippet: string };
type Entry =
  | { kind: 'page'; address: string; title: string; html: string; authorName: string }
  | { kind: 'notfound'; address: string }
  | { kind: 'apierror'; address: string; what: 'page' | 'search' }
  | { kind: 'search'; query: string; results: SearchResult[]; at: string };

export default function Home() {
  const [people, setPeople] = useState<string[]>([]);
  const [person, setPerson] = useState('');
  const [stack, setStack] = useState<Entry[]>([]);
  const [ptr, setPtr] = useState(-1);
  const [addressInput, setAddressInput] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [history, setHistory] = useState<Visit[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showPublish, setShowPublish] = useState(false);
  const [pubAddress, setPubAddress] = useState('');
  const [pubTitle, setPubTitle] = useState('');
  const [pubHtml, setPubHtml] = useState('');
  const [pubMsg, setPubMsg] = useState('');
  const [loadingNav, setLoadingNav] = useState(false);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [apiDown, setApiDown] = useState(false);

  const current: Entry | null = ptr >= 0 && ptr < stack.length ? stack[ptr] : null;
  const canBack = ptr > 0;
  const canForward = ptr < stack.length - 1;
  const busy = loadingNav || loadingSearch;

  const loadHistory = async () => {
    if (!person) return;
    try {
      const res = await fetch(API + '/visits?person=' + encodeURIComponent(person));
      if (res.ok) setHistory((await res.json()) as Visit[]);
    } catch {
      // API down: history just stays as it is
    }
  };

  const loadPeople = async () => {
    try {
      const res = await fetch(API + '/people');
      if (!res.ok) return;
      setApiDown(false);
      const data = (await res.json()) as { name: string }[];
      const names = data.map((p) => p.name);
      setPeople(names);
      const preferred = names.includes('Sana') ? 'Sana' : names[0];
      if (preferred) setPerson((prev) => (prev === '' ? preferred : prev));
    } catch {
      // API down: picker stays empty and the banner explains why
      setApiDown(true);
    }
  };

  useEffect(() => {
    void loadPeople();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setStack([]);
    setPtr(-1);
    setAddressInput('');
    setHistory([]);
    void loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [person]);

  const postVisit = async (address: string, via: string) => {
    if (!person) return;
    try {
      await fetch(API + '/visits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personName: person, address, via }),
      });
    } catch {
      // ignore: browsing must never break because a visit failed to save
    }
    await loadHistory();
  };

  const pushEntry = (entry: Entry) => {
    setStack((prev) => [...prev.slice(0, ptr + 1), entry]);
    setPtr(ptr + 1);
  };

  const navigate = async (rawAddress: string, via: string) => {
    const address = rawAddress.trim().toLowerCase();
    if (!address) return;
    setAddressInput(address);
    setLoadingNav(true);
    try {
      const res = await fetch(API + '/sites/' + encodeURIComponent(address));
      if (res.ok) {
        const site = (await res.json()) as SiteData;
        pushEntry({
          kind: 'page',
          address: site.address,
          title: site.title,
          html: site.html,
          authorName: site.authorName,
        });
      } else {
        pushEntry({ kind: 'notfound', address });
      }
    } catch {
      // The fetch itself failed: the API is unreachable, which is a
      // different problem from "no site lives at this address".
      pushEntry({ kind: 'apierror', address, what: 'page' });
    } finally {
      setLoadingNav(false);
    }
    await postVisit(address, via);
  };

  const goBack = () => {
    if (!canBack) return;
    const target = stack[ptr - 1];
    setPtr(ptr - 1);
    if (target.kind === 'page' || target.kind === 'notfound' || target.kind === 'apierror') {
      setAddressInput(target.address);
      void postVisit(target.address, 'back');
    }
  };

  const goForward = () => {
    if (!canForward) return;
    const target = stack[ptr + 1];
    setPtr(ptr + 1);
    if (target.kind === 'page' || target.kind === 'notfound' || target.kind === 'apierror') {
      setAddressInput(target.address);
      void postVisit(target.address, 'forward');
    }
  };

  const doSearch = async (e: FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    setLoadingSearch(true);
    try {
      const res = await fetch(API + '/search?q=' + encodeURIComponent(q));
      if (res.ok) {
        const results = (await res.json()) as SearchResult[];
        pushEntry({ kind: 'search', query: q, results, at: new Date().toISOString() });
      } else {
        pushEntry({ kind: 'search', query: q, results: [], at: new Date().toISOString() });
      }
    } catch {
      pushEntry({ kind: 'apierror', address: q, what: 'search' });
    } finally {
      setLoadingSearch(false);
    }
  };

  // ONE delegated click handler: published HTML never navigates by itself.
  // Links inside pages are <a data-address="..."> and only this handler
  // turns a click into a navigation.
  const onPageClick = (e: MouseEvent<HTMLDivElement>) => {
    const el = (e.target as HTMLElement).closest('[data-address]');
    if (!el) return;
    e.preventDefault();
    const addr = el.getAttribute('data-address');
    if (addr) void navigate(addr, 'link');
  };

  const publish = async (e: FormEvent) => {
    e.preventDefault();
    setPubMsg('');
    if (!person) {
      setPubMsg('Pick a person first — the author is whoever is browsing.');
      return;
    }
    try {
      const res = await fetch(API + '/sites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: pubAddress,
          title: pubTitle,
          html: pubHtml,
          authorName: person,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        setPubMsg('Error: ' + (data?.message ?? 'could not publish'));
        return;
      }
      const addr = pubAddress.trim().toLowerCase();
      setPubAddress('');
      setPubTitle('');
      setPubHtml('');
      setShowPublish(false);
      await navigate(addr, 'typed');
    } catch {
      setPubMsg('Error: API is not reachable.');
    }
  };

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brandbar">
          <div className="brand">
            <span className="brand-name">Wyxan</span>
            <span className="brand-tag">A small web, and its browser</span>
          </div>
          <nav className="brandnav" aria-label="Sections">
            <button
              className={showHistory ? 'navbtn active' : 'navbtn'}
              onClick={() => {
                const next = !showHistory;
                setShowHistory(next);
                if (next) void loadHistory();
              }}
            >
              Retrace
            </button>
            <button
              className={showPublish ? 'navbtn active' : 'navbtn'}
              onClick={() => setShowPublish(!showPublish)}
            >
              Publish
            </button>
          </nav>
        </div>

        <span className="section-label">Browse</span>
        <div className="row">
          <button disabled={!canBack || busy} onClick={goBack}>&larr; Back</button>
          <button disabled={!canForward || busy} onClick={goForward}>Forward &rarr;</button>
          <form
            className="addressbar"
            onSubmit={(e) => {
              e.preventDefault();
              void navigate(addressInput, 'typed');
            }}
          >
            <input
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="Type an address, e.g. tidepool.zz"
              disabled={loadingNav}
              aria-label="Address"
            />
            <button type="submit" disabled={loadingNav}>
              {loadingNav ? 'Loading…' : 'Go'}
            </button>
          </form>
          <label>
            Browsing as{' '}
            <select value={person} onChange={(e) => setPerson(e.target.value)}>
              {people.length === 0 && <option value="">(run the seed)</option>}
              {people.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
        </div>

        <span className="section-label">Search</span>
        <div className="row">
          <form className="searchbar" onSubmit={doSearch}>
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search the words inside pages"
              disabled={loadingSearch}
              aria-label="Search"
            />
            <button type="submit" disabled={loadingSearch}>
              {loadingSearch ? 'Searching…' : 'Search'}
            </button>
          </form>
        </div>

        {busy && (
          <div className="loadingbar" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            {loadingNav ? 'Loading page…' : 'Searching…'}
          </div>
        )}
        {apiDown && (
          <p className="apibanner" role="alert">
            Can&apos;t reach the Wyxan API right now — pages, search and history
            won&apos;t load until it&apos;s back.
          </p>
        )}
      </header>

      {showPublish && (
        <form className="panel" onSubmit={publish}>
          <span className="section-label">Publish a site</span>
          <input
            value={pubAddress}
            onChange={(e) => setPubAddress(e.target.value)}
            placeholder="Address, e.g. myplace.zz"
            required
          />
          <input
            value={pubTitle}
            onChange={(e) => setPubTitle(e.target.value)}
            placeholder="Title"
            required
          />
          <textarea
            value={pubHtml}
            onChange={(e) => setPubHtml(e.target.value)}
            placeholder="Your HTML, e.g. <p>Hello. Visit <a href=&quot;tidepool.zz&quot;>the pools</a></p>"
            rows={4}
            required
          />
          <button type="submit">Publish as {person || '...'}</button>
          {pubMsg && <p className="pubmsg">{pubMsg}</p>}
        </form>
      )}

      <main className="layout">
        <section className="pageview" onClick={onPageClick}>
          {!current && (
            <div className="empty-state">
              <h1>Welcome to Wyxan</h1>
              <p>
                Type an address above — try <b>tidepool.zz</b> — follow the links
                inside pages, or search for a word that only lives inside a page,
                like <b>lanterns</b>. Everything you visit is retraced in your
                history, and you can publish a site of your own.
              </p>
            </div>
          )}

          {current && current.kind === 'page' && (
            <div>
              <p className="byline">{current.title} — by {current.authorName}</p>
              <div dangerouslySetInnerHTML={{ __html: current.html }} />
            </div>
          )}

          {current && current.kind === 'notfound' && (
            <div className="empty-state">
              <h1>This address leads nowhere</h1>
              <p>
                No site lives at <b>{current.address}</b> — the address was
                reached, but nothing is published there. The visit is still
                recorded in your history: you were here, it just was not.
              </p>
              <p>
                Try <b>tidepool.zz</b> instead, or search for a word like{' '}
                <b>lanterns</b>.
              </p>
            </div>
          )}

          {current && current.kind === 'apierror' && (
            <div className="empty-state error-state">
              <h1>Can&apos;t reach the Wyxan API</h1>
              <p>
                {current.what === 'search' ? (
                  <>
                    Your search for <b>{current.address}</b> never arrived — the
                    browser could not contact the API at all. This is different
                    from a page that does not exist: nothing answered.
                  </>
                ) : (
                  <>
                    The browser could not contact the API to load{' '}
                    <b>{current.address}</b>. This is different from an address
                    that leads nowhere: nothing answered, so we don&apos;t know
                    whether the site exists.
                  </>
                )}
              </p>
              <p>
                Check that the API is running, then try again. Locally it lives
                at <b>http://localhost:3001</b>; when deployed, the web app
                reads its address from <b>NEXT_PUBLIC_API_URL</b>.
              </p>
            </div>
          )}

          {current && current.kind === 'search' && (
            <div>
              <h1>Results for &quot;{current.query}&quot;</h1>
              <p className="searchmeta">
                Searched at {new Date(current.at).toLocaleString()} ·{' '}
                {current.results.length}{' '}
                {current.results.length === 1 ? 'page' : 'pages'} matched
              </p>
              {current.results.length === 0 && (
                <div className="empty-state">
                  <p>
                    No page contains that word. Try <b>lanterns</b> — it only
                    lives inside one page on this little web.
                  </p>
                </div>
              )}
              {current.results.map((r) => (
                <div key={r.address} className="result card">
                  <button className="linklike" onClick={() => void navigate(r.address, 'search')}>
                    {r.title}
                  </button>
                  <p className="result-address">{r.address}</p>
                  <p>{r.snippet}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {showHistory && (
          <aside className="history">
            <h2>Retrace{person ? ' — ' + person + "'s trail" : ''}</h2>
            {history.length === 0 && (
              <div className="empty-state">
                <p>
                  No visits yet. Type an address above — try <b>tidepool.zz</b>{' '}
                  — and your trail will appear here.
                </p>
              </div>
            )}
            <ol className="visitlist">
              {[...history].reverse().map((v, i) => (
                <li key={i} className="visit-card">
                  <button className="linklike" onClick={() => void navigate(v.address, 'history')}>
                    {v.address}
                  </button>
                  <small className="visit-meta">
                    <time dateTime={v.at}>{new Date(v.at).toLocaleString()}</time>
                    <span className="via-badge">via {v.via}</span>
                  </small>
                </li>
              ))}
            </ol>
          </aside>
        )}
      </main>
    </div>
  );
}
