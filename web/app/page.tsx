'use client';

import { useEffect, useState } from 'react';
import type { FormEvent, MouseEvent } from 'react';

const API = 'http://localhost:3001';

type SiteData = { address: string; title: string; html: string; authorName: string };
type Visit = { personName: string; address: string; at: string; via: string };
type SearchResult = { address: string; title: string; snippet: string };
type Entry =
  | { kind: 'page'; address: string; title: string; html: string; authorName: string }
  | { kind: 'notfound'; address: string }
  | { kind: 'search'; query: string; results: SearchResult[] };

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

  const current: Entry | null = ptr >= 0 && ptr < stack.length ? stack[ptr] : null;
  const canBack = ptr > 0;
  const canForward = ptr < stack.length - 1;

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
      const data = (await res.json()) as { name: string }[];
      const names = data.map((p) => p.name);
      setPeople(names);
      const preferred = names.includes('Sana') ? 'Sana' : names[0];
      if (preferred) setPerson((prev) => (prev === '' ? preferred : prev));
    } catch {
      // API down: picker stays empty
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
      pushEntry({ kind: 'notfound', address });
    }
    await postVisit(address, via);
  };

  const goBack = () => {
    if (!canBack) return;
    const target = stack[ptr - 1];
    setPtr(ptr - 1);
    if (target.kind === 'page' || target.kind === 'notfound') {
      setAddressInput(target.address);
      void postVisit(target.address, 'back');
    }
  };

  const goForward = () => {
    if (!canForward) return;
    const target = stack[ptr + 1];
    setPtr(ptr + 1);
    if (target.kind === 'page' || target.kind === 'notfound') {
      setAddressInput(target.address);
      void postVisit(target.address, 'forward');
    }
  };

  const doSearch = async (e: FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    let results: SearchResult[] = [];
    try {
      const res = await fetch(API + '/search?q=' + encodeURIComponent(q));
      if (res.ok) results = (await res.json()) as SearchResult[];
    } catch {
      results = [];
    }
    pushEntry({ kind: 'search', query: q, results });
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
        <div className="row">
          <button disabled={!canBack} onClick={goBack}>&larr; Back</button>
          <button disabled={!canForward} onClick={goForward}>Forward &rarr;</button>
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
            />
            <button type="submit">Go</button>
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
        <div className="row">
          <form className="searchbar" onSubmit={doSearch}>
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search the words inside pages"
            />
            <button type="submit">Search</button>
          </form>
          <button
            onClick={() => {
              const next = !showHistory;
              setShowHistory(next);
              if (next) void loadHistory();
            }}
          >
            {showHistory ? 'Hide history' : 'History'}
          </button>
          <button onClick={() => setShowPublish(!showPublish)}>
            {showPublish ? 'Close publish' : 'Publish a site'}
          </button>
        </div>
      </header>

      {showPublish && (
        <form className="panel" onSubmit={publish}>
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
            <div>
              <h1>A small web, and its browser</h1>
              <p>
                Type an address above — try <b>tidepool.zz</b> — follow the links
                inside pages, or search for a word that only lives inside a page,
                like <b>lanterns</b>.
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
            <div>
              <h1>This address leads nowhere</h1>
              <p>
                No site lives at <b>{current.address}</b>. The visit is still
                recorded in your history — you were here, it just was not.
              </p>
            </div>
          )}

          {current && current.kind === 'search' && (
            <div>
              <h1>Results for &quot;{current.query}&quot;</h1>
              {current.results.length === 0 && <p>No page contains that word.</p>}
              {current.results.map((r) => (
                <div key={r.address} className="result">
                  <button className="linklike" onClick={() => void navigate(r.address, 'search')}>
                    {r.title} — {r.address}
                  </button>
                  <p>{r.snippet}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {showHistory && (
          <aside className="history">
            <h2>{person ? person + ' — history' : 'History'}</h2>
            {history.length === 0 && <p>No visits yet.</p>}
            <ol>
              {[...history].reverse().map((v, i) => (
                <li key={i}>
                  <button className="linklike" onClick={() => void navigate(v.address, 'history')}>
                    {v.address}
                  </button>{' '}
                  <small>
                    {new Date(v.at).toLocaleString()} · via {v.via}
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
