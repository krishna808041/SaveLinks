import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
const C = [
  "social",
  "tools",
  "photography",
  "Internet",
  "shopping and food",
  "games",
  "travel",
  "lifestyle and health",
  "office",
  "finance",
  "education",
  "info and reading",
  "others",
];

const IMPORTANCE_ITEMS = [
  {
    title: "Zero Lost Links",
    desc: "Keep jobs, docs, sheets, chats, and support URLs in one searchable hub instead of buried tabs.",
    grad: "linear-gradient(90deg, #315eea, #06b6d4)",
  },
  {
    title: "Smart Duplicate Guard",
    desc: "Instant exact and partial-match warnings prevent clutter before you save another copy.",
    grad: "linear-gradient(90deg, #ec4899, #f59e0b)",
  },
  {
    title: "Live Health Radar",
    desc: "Spot LIVE, BLOCKED, or DEAD links on demand so critical bookmarks never fail mid-task.",
    grad: "linear-gradient(90deg, #10b981, #315eea)",
  },
  {
    title: "One-Click Recall",
    desc: "Track usage counts, last-opened timestamps, and pinned essentials across work and life.",
    grad: "linear-gradient(90deg, #8b5cf6, #ec4899)",
  },
];

async function req(u, o = {}) {
  const r = await fetch(API + u, {
    headers: { "Content-Type": "application/json", ...(o.headers || {}) },
    ...o,
  });
  const data = await r.json().catch(() => null);
  if (!r.ok) {
    throw new Error(data?.error || `Request failed (${r.status})`);
  }
  return data;
}

function formatDate(v) {
  if (!v) return "Never";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "Never" : d.toLocaleDateString();
}

function App() {
  const [links, setLinks] = useState([]);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [form, setForm] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [health, setHealth] = useState("");
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [sort, setSort] = useState("newest");
  const [dupes, setDupes] = useState(null);
  const [checkingIds, setCheckingIds] = useState({});
  const [batchChecking, setBatchChecking] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("savelinks-theme") || "light");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("savelinks-theme", theme);
  }, [theme]);

  const notify = useCallback((msg) => {
    setToast(msg);
    window.clearTimeout(notify._t);
    notify._t = window.setTimeout(() => setToast(""), 2000);
  }, []);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        search,
        category: filter,
        healthStatus: health,
        sort,
      });
      if (pinnedOnly) params.set("pinned", "true");
      const data = await req(`/links?${params.toString()}`);
      setLinks(Array.isArray(data) ? data : []);
      setError("");
    } catch (e) {
      setLinks([]);
      setError(e.message || "Failed to load links");
    }
  }, [search, filter, health, pinnedOnly, sort]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!form) return;
    const onKey = (e) => {
      if (e.key === "Escape") setForm(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [form]);

  const safeLinks = useMemo(() => (Array.isArray(links) ? links : []), [links]);
  const liveCount = useMemo(
    () => safeLinks.filter((x) => x.healthStatus === "LIVE").length,
    [safeLinks],
  );
  const issueCount = useMemo(
    () => safeLinks.filter((x) => ["DEAD", "BLOCKED"].includes(x.healthStatus)).length,
    [safeLinks],
  );
  const pinnedCount = useMemo(
    () => safeLinks.filter((x) => x.isPinned).length,
    [safeLinks],
  );

  const edit = (x) => {
    setDupes(null);
    setForm(
      x || {
        title: "",
        rawLink: "",
        category: "others",
        description: "",
        note: "",
        tags: [],
        isPinned: false,
      },
    );
  };

  const duplicate = async (rawOverride) => {
    const raw = (typeof rawOverride === "string" ? rawOverride : form?.rawLink || "").trim();
    if (!raw) return;
    try {
      const d = await req(`/links/duplicates?rawLink=${encodeURIComponent(raw)}`);
      setDupes(d);
    } catch {
      setDupes(null);
    }
  };

  useEffect(() => {
    if (!form?.rawLink?.trim()) return;
    const t = window.setTimeout(() => {
      void duplicate(form.rawLink);
    }, 350);
    return () => window.clearTimeout(t);
  }, [form?.rawLink]);

  const save = async () => {
    if (!form) return;
    try {
      const tags = Array.isArray(form.tags)
        ? form.tags
        : String(form.tags || "")
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean);
      await req(form._id ? `/links/${form._id}` : "/links", {
        method: form._id ? "PATCH" : "POST",
        body: JSON.stringify({ ...form, tags }),
      });
      setForm(null);
      setDupes(null);
      notify(form._id ? "Link updated" : "Link saved");
      await load();
    } catch (e) {
      setError(e.message || "Save failed");
    }
  };

  const open = (x) => {
    setLinks((prev) =>
      prev.map((item) =>
        item._id === x._id
          ? { ...item, clickCount: (item.clickCount || 0) + 1, lastOpenedAt: new Date().toISOString() }
          : item,
      ),
    );
    void req(`/links/${x._id}/open`, { method: "PATCH" }).catch(() => {});
    window.open(x.rawLink, "_blank", "noopener,noreferrer");
  };

  const recheckOne = async (id) => {
    setCheckingIds((p) => ({ ...p, [id]: true }));
    try {
      await req(`/links/${id}/check`, { method: "POST" });
      notify("Health rechecked");
      await load();
    } catch (e) {
      setError(e.message || "Recheck failed");
    } finally {
      setCheckingIds((p) => ({ ...p, [id]: false }));
    }
  };

  const checkVisible = async () => {
    setBatchChecking(true);
    try {
      await req("/links/check-visible", {
        method: "POST",
        body: JSON.stringify({ ids: safeLinks.map((x) => x._id) }),
      });
      notify("Visible links checked");
      await load();
    } catch (e) {
      setError(e.message || "Batch check failed");
    } finally {
      setBatchChecking(false);
    }
  };

  return (
    <main>
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">S</div>
          <b>SaveLinks</b>
        </div>
        <button
          className="ghost"
          onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
        >
          {theme === "light" ? "Dark UI" : "Daylight UI"}
        </button>
        <button className="ghost" disabled={batchChecking} onClick={checkVisible}>
          {batchChecking ? "Checking…" : "Check Visible"}
        </button>
        <button onClick={() => edit()}>＋ Add Link</button>
      </header>

      <section className="stats-bar" aria-label="Link statistics">
        <div className="stat-chip">
          <small>Total</small>
          <strong>{safeLinks.length}</strong>
        </div>
        <div className="stat-chip live">
          <small>Live</small>
          <strong>{liveCount}</strong>
        </div>
        <div className="stat-chip warn">
          <small>Dead / Blocked</small>
          <strong>{issueCount}</strong>
        </div>
        <div className="stat-chip pin">
          <small>Pinned</small>
          <strong>{pinnedCount}</strong>
        </div>
      </section>

      <section className="hero-value" aria-label="Why SaveLinks matters">
        <div className="hero-top">
          <div>
            <h1>Why SaveLinks Matters</h1>
            <p>
              Your everyday web hub for jobs, docs, sheets, chats, shopping, and research—kept
              clean with duplicate warnings and live URL health checks.
            </p>
          </div>
        </div>
        <div className="importance-grid">
          {IMPORTANCE_ITEMS.map((item) => (
            <div
              key={item.title}
              className="importance-card"
              style={{ "--card-grad": item.grad }}
            >
              <b>{item.title}</b>
              <span>{item.desc}</span>
            </div>
          ))}
        </div>
      </section>

      {error && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}

      <section className="filters">
        <input
          placeholder="Search links, titles, tags…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All categories</option>
          {C.map((x) => (
            <option key={x} value={x}>
              {x}
            </option>
          ))}
        </select>
        <select value={health} onChange={(e) => setHealth(e.target.value)}>
          <option value="">All health</option>
          {["LIVE", "DEAD", "BLOCKED", "UNCHECKED"].map((x) => (
            <option key={x} value={x}>
              {x}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={`ghost ${pinnedOnly ? "active" : ""}`}
          onClick={() => setPinnedOnly((p) => !p)}
        >
          Pinned Only
        </button>
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Newest</option>
          <option value="pinned">Pinned</option>
          <option value="mostUsed">Most used</option>
          <option value="recentlyOpened">Recently opened</option>
          <option value="health">Health</option>
        </select>
      </section>

      <div className="category-pills" role="tablist" aria-label="Categories">
        <button
          type="button"
          className={`pill ${filter === "" ? "active" : ""}`}
          onClick={() => setFilter("")}
        >
          All
        </button>
        {C.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`pill ${filter === cat ? "active" : ""}`}
            onClick={() => setFilter((prev) => (prev === cat ? "" : cat))}
          >
            {cat}
          </button>
        ))}
      </div>

      {safeLinks.length === 0 ? (
        <div className="empty-state">
          <h3>No links match your current view</h3>
          <p>Save a new link or clear filters to bring back your hub.</p>
          <button onClick={() => edit()}>＋ Add Your First Link</button>
        </div>
      ) : (
        <div className="grid">
          {safeLinks.map((x) => (
            <article
              key={x._id}
              className={`link-card ${x.isPinned ? "pinned" : ""}`}
              data-category={x.category}
            >
              <div className="row">
                <img
                  src={
                    x.favicon ||
                    "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24'><rect width='24' height='24' rx='6' fill='%23315eea'/></svg>"
                  }
                  alt=""
                />
                <h3 title={x.title}>{x.title}</h3>
                <em className={x.healthStatus}>{x.healthStatus}</em>
              </div>

              <div className="meta-row">
                <span className="cat-badge">{x.category}</span>
                {x.isPinned && <span className="pin-badge">Pinned</span>}
              </div>

              {x.description && <p className="desc">{x.description}</p>}
              {x.note && <p className="note">{x.note}</p>}

              {x.tags?.length > 0 && (
                <div className="tags">
                  {x.tags.map((t) => (
                    <label key={t}>#{t}</label>
                  ))}
                </div>
              )}

              <div className="card-metrics">
                <span className="metric-chip">Opens: {x.clickCount || 0}</span>
                <span className="metric-chip">Checked: {formatDate(x.lastCheckedAt)}</span>
              </div>

              <footer>
                <button onClick={() => open(x)}>Open</button>
                <button
                  className="ghost"
                  onClick={() => {
                    navigator.clipboard?.writeText(x.rawLink);
                    notify("Link copied");
                  }}
                >
                  Copy
                </button>
                <button
                  className="ghost"
                  disabled={!!checkingIds[x._id]}
                  onClick={() => recheckOne(x._id)}
                >
                  {checkingIds[x._id] ? "Checking…" : "Recheck"}
                </button>
                <button className="ghost" onClick={() => edit(x)}>
                  Edit
                </button>
                <button
                  className="danger"
                  onClick={() => {
                    if (!confirm("Delete this link?")) return;
                    void req(`/links/${x._id}`, { method: "DELETE" })
                      .then(() => {
                        notify("Link deleted");
                        return load();
                      })
                      .catch((e) => setError(e.message));
                  }}
                >
                  Delete
                </button>
              </footer>
            </article>
          ))}
        </div>
      )}

      {form && (
        <div className="modal" onClick={(e) => e.target === e.currentTarget && setForm(null)}>
          <div className="dialog" role="dialog" aria-modal="true">
            <h2>{form._id ? "Edit Link" : "Add Link"}</h2>
            <input
              placeholder="Paste URL, file, or custom link"
              value={form.rawLink}
              onChange={(e) => setForm({ ...form, rawLink: e.target.value })}
              onBlur={() => void duplicate()}
            />

            {dupes && (dupes.exactMatch || dupes.partialMatches?.length > 0) && (
              <aside>
                <strong>Duplicate / partial match detected:</strong>
                {[dupes.exactMatch, ...(dupes.partialMatches || [])]
                  .filter(Boolean)
                  .map((item) => (
                    <span key={item.rawLink}>
                      {item.title} ({item.category}) — {item.rawLink}
                    </span>
                  ))}
              </aside>
            )}

            <input
              placeholder="Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {C.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <textarea
              rows={2}
              placeholder="Personal note"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />
            <input
              placeholder="Tags, comma-separated"
              value={Array.isArray(form.tags) ? form.tags.join(", ") : form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
            />
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="checkbox"
                checked={!!form.isPinned}
                onChange={(e) => setForm({ ...form, isPinned: e.target.checked })}
              />
              Pin to top
            </label>
            <div className="dialog-actions">
              <button type="button" className="ghost" onClick={() => setForm(null)}>
                Cancel
              </button>
              <button type="button" onClick={() => void save()}>
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
