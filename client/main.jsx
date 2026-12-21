import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  Plus,
  Search,
  ChevronRight,
  X,
  Trash2,
  CircleDot,
  CircleCheck,
  Loader,
  Layers,
  RotateCw,
} from "lucide-react";
import { request } from "./api";
import "./style.css";

const statuses = ["Open", "Investigating", "Resolved"];
const levels = ["Critical", "High", "Low"];
const defaults = {
  title: "",
  service: "",
  severity: "High",
  status: "Open",
  owner: "",
  details: "",
  resolution: "",
};

function Editor({ record, close, commit }) {
  const dialog = useRef(null);
  const [status, setStatus] = useState(record.status);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  async function save(data) {
    setBusy(true);
    try {
      const saved = await request(
        !data ? "DELETE" : record._id ? "PUT" : "POST",
        record._id,
        data,
      );
      commit(saved, record._id);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="heading"
      onCancel={(e) => (busy ? e.preventDefault() : close())}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(Object.fromEntries(new FormData(e.currentTarget)));
        }}
      >
        <div className="row">
          <h2 id="heading">{record._id ? "Edit incident" : "New incident"}</h2>
          <button
            type="button"
            disabled={busy}
            aria-label="Close"
            onClick={close}
          >
            <X />
          </button>
        </div>
        <label>
          Title
          <input
            name="title"
            required
            minLength="5"
            maxLength="100"
            defaultValue={record.title}
            placeholder="What went wrong?"
          />
        </label>
        <section>
          <label>
            Service
            <input
              required
              name="service"
              minLength="2"
              maxLength="40"
              defaultValue={record.service}
            />
          </label>
          <label>
            Owner
            <input
              name="owner"
              placeholder="Unassigned"
              maxLength="50"
              defaultValue={record.owner}
            />
          </label>
          <label>
            Severity
            <select name="severity" defaultValue={record.severity}>
              {levels.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </section>
        <label>
          Details
          <textarea
            name="details"
            required
            minLength="5"
            maxLength="1000"
            defaultValue={record.details}
          />
        </label>
        <label>
          Resolution{status !== "Resolved" ? " (optional)" : ""}
          <textarea
            name="resolution"
            required={status === "Resolved"}
            minLength={status === "Resolved" ? 5 : 0}
            maxLength="500"
            defaultValue={record.resolution}
            placeholder="How was the issue fixed?"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="row">
          {record._id && (
            <button
              type="button"
              className="delete"
              disabled={busy}
              onClick={() => {
                if (confirm("Delete this incident permanently?")) save();
              }}
            >
              <Trash2 size={16} /> Delete
            </button>
          )}
          <button disabled={busy} className="primary">
            {busy ? "Saving…" : record._id ? "Save changes" : "Create incident"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

function Board() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("All incidents");
  const [level, setLevel] = useState("");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  async function load() {
    setLoading(true);
    setError("");
    try {
      setItems(await request());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  function reset() {
    setFilter("All incidents");
    setLevel("");
    setQuery("");
  }
  function commit(saved, id) {
    const rest = items.filter((i) => i._id !== id);
    setItems(saved ? [saved, ...rest] : rest);
    setEditing(null);
    reset();
  }
  const visible = items.filter(
    (i) =>
      (filter === "All incidents" || filter === i.status) &&
      (!level || level === i.severity) &&
      [i.title, i.service, i.owner]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <header>
        <div className="wrap row">
          <strong>
            <Activity /> Relay
          </strong>
          <span>Operations workspace</span>
        </div>
      </header>
      <main className="wrap">
        <div className="row">
          <h1>Incident desk</h1>
          <button
            className="primary"
            disabled={loading || !!error}
            onClick={() => setEditing(defaults)}
          >
            <Plus size={18} />
            New incident
          </button>
        </div>
        <div className="cards">
          {["All incidents", ...statuses].map((s, index) => {
            const Icon = [Layers, CircleDot, Loader, CircleCheck][index];
            return (
              <button
                key={s}
                aria-pressed={filter === s}
                onClick={() => setFilter(s)}
              >
                <Icon size={19} />
                {s}
                <b>
                  {loading || error
                    ? "–"
                    : items.filter((i) => !index || s === i.status).length}
                </b>
              </button>
            );
          })}
        </div>
        <article>
          <div className="tools">
            <div className="search">
              <Search size={18} />
              <input
                type="search"
                aria-label="Search incidents"
                placeholder="Search incidents, services or owners"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <select
              aria-label="Filter severity"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            >
              <option value="">All severities</option>
              {levels.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
            <button aria-label="Refresh" disabled={loading} onClick={load}>
              <RotateCw size={17} />
            </button>
          </div>
          {loading ? (
            <p>Loading incidents…</p>
          ) : error ? (
            <p role="alert">
              {error} <button onClick={load}>Retry</button>
            </p>
          ) : !visible.length ? (
            <p>
              {items.length ? (
                <>
                  No matches. <button onClick={reset}>Clear filters</button>
                </>
              ) : (
                "No incidents yet. Create your first incident above."
              )}
            </p>
          ) : (
            <>
              <div className="grid headings">
                <span>Incident / Service</span>
                <span>Severity</span>
                <span>Status</span>
                <span>Owner</span>
                <span>Updated</span>
              </div>
              {visible.map((i) => (
                <button
                  className="grid item"
                  key={i._id}
                  onClick={() => setEditing(i)}
                >
                  <span>
                    {i.title}
                    <small>{i.service}</small>
                  </span>
                  <span className={i.severity}>{i.severity}</span>
                  <span className={"pill " + i.status}>{i.status}</span>
                  <span className="owner">{i.owner || "Unassigned"}</span>
                  <time>
                    {new Date(i.updatedAt).toLocaleString("en-GB", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                  <ChevronRight size={16} />
                </button>
              ))}
              <footer>
                Showing {visible.length} of {items.length} incidents
              </footer>
            </>
          )}
        </article>
      </main>
      {editing && (
        <Editor
          record={editing}
          close={() => setEditing(null)}
          commit={commit}
        />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<Board />);
