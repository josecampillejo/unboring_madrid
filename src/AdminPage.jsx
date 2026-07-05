import { useEffect, useState } from "react";
import { getAdminToken, setAdminToken, clearAdminToken } from "./utils/adminToken";
import "./App.css";

const EMPTY_FORM = {
  id: null,
  name: "",
  url: "",
  selectors: { item: "", title: "", date: "", link: "", image: "", linkAttr: "href", imageAttr: "src" },
};

function api(path, token, options = {}) {
  return fetch(`/api/${path}`, {
    ...options,
    headers: {
      "content-type": "application/json",
      "x-admin-token": token,
      ...options.headers,
    },
  });
}

export default function AdminPage() {
  const [token, setToken] = useState(getAdminToken());
  const [tokenInput, setTokenInput] = useState("");
  const [authError, setAuthError] = useState(null);
  const [sites, setSites] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scrapeStatus, setScrapeStatus] = useState(null);

  useEffect(() => {
    if (!token) return;
    loadSites(token);
  }, [token]);

  function loadSites(currentToken) {
    api("sites", currentToken)
      .then((res) => {
        if (res.status === 401) throw new Error("Token no válido");
        return res.json();
      })
      .then((data) => {
        setSites(data);
        setAuthError(null);
      })
      .catch((err) => {
        setAuthError(err.message);
        setSites([]);
      });
  }

  function handleLogin(e) {
    e.preventDefault();
    setAdminToken(tokenInput);
    setToken(tokenInput);
  }

  function handleLogout() {
    clearAdminToken();
    setToken("");
    setSites([]);
  }

  function updateSelector(field, value) {
    setForm((f) => ({ ...f, selectors: { ...f.selectors, [field]: value } }));
  }

  async function handleTestScrape() {
    setPreviewLoading(true);
    setPreviewError(null);
    setPreview(null);
    try {
      const res = await api("test-scrape", token, {
        method: "POST",
        body: JSON.stringify({ name: form.name, url: form.url, selectors: form.selectors }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al probar la web");
      setPreview(data.events);
    } catch (err) {
      setPreviewError(err.message);
    } finally {
      setPreviewLoading(false);
    }
  }

  async function handleSaveSite(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const method = form.id ? "PUT" : "POST";
      const res = await api("sites", token, { method, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo guardar la web");
      setForm(EMPTY_FORM);
      setPreview(null);
      loadSites(token);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleEditSite(site) {
    setForm({
      id: site.id,
      name: site.name,
      url: site.url,
      selectors: { linkAttr: "href", imageAttr: "src", ...site.selectors },
    });
    setPreview(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDeleteSite(id) {
    if (!confirm("¿Eliminar esta web del repositorio?")) return;
    await api(`sites?id=${id}`, token, { method: "DELETE" });
    loadSites(token);
  }

  async function handleScrapeNow() {
    setScrapeStatus("Ejecutando scraping…");
    try {
      const res = await api("scrape-now", token, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al ejecutar el scraping");
      setScrapeStatus(
        `Listo: ${data.count} eventos guardados.${data.errors?.length ? ` ${data.errors.length} webs fallaron.` : ""}`
      );
    } catch (err) {
      setScrapeStatus(err.message);
    }
  }

  if (!token) {
    return (
      <div className="admin-page">
        <h1>Acceso admin</h1>
        <form onSubmit={handleLogin} className="admin-login">
          <input
            type="password"
            placeholder="Token de administrador"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
          />
          <button type="submit">Entrar</button>
        </form>
        <a href="/">← Volver a los planes</a>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1>Repositorio de webs</h1>
        <div>
          <button onClick={handleScrapeNow} className="secondary-btn">
            Forzar scraping ahora
          </button>
          <button onClick={handleLogout} className="secondary-btn">
            Salir
          </button>
        </div>
      </div>
      {scrapeStatus && <p className="status-message">{scrapeStatus}</p>}
      {authError && <p className="status-message error">{authError}</p>}

      <form onSubmit={handleSaveSite} className="site-form">
        <h2>{form.id ? "Editar web" : "Añadir nueva web"}</h2>
        <label>
          Nombre del centro cultural
          <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
        </label>
        <label>
          URL de la página de listado de eventos
          <input
            type="url"
            value={form.url}
            onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
            required
          />
        </label>

        <div className="selector-grid">
          <label>
            Selector CSS de cada evento (obligatorio)
            <input
              placeholder=".evento, article.card…"
              value={form.selectors.item}
              onChange={(e) => updateSelector("item", e.target.value)}
              required
            />
          </label>
          <label>
            Selector del título (relativo)
            <input value={form.selectors.title} onChange={(e) => updateSelector("title", e.target.value)} />
          </label>
          <label>
            Selector de la fecha (relativo)
            <input value={form.selectors.date} onChange={(e) => updateSelector("date", e.target.value)} />
          </label>
          <label>
            Selector del enlace (relativo, normalmente "a")
            <input value={form.selectors.link} onChange={(e) => updateSelector("link", e.target.value)} />
          </label>
          <label>
            Selector de la imagen (relativo, normalmente "img")
            <input value={form.selectors.image} onChange={(e) => updateSelector("image", e.target.value)} />
          </label>
          <label>
            Atributo del enlace (por defecto "href")
            <input value={form.selectors.linkAttr} onChange={(e) => updateSelector("linkAttr", e.target.value)} />
          </label>
          <label>
            Atributo de la imagen (usa "data-src" si la web hace lazy-load)
            <input value={form.selectors.imageAttr} onChange={(e) => updateSelector("imageAttr", e.target.value)} />
          </label>
        </div>

        <div className="form-actions">
          <button type="button" onClick={handleTestScrape} disabled={!form.url || !form.selectors.item}>
            {previewLoading ? "Probando…" : "Probar selectores"}
          </button>
          <button type="submit" disabled={saving}>
            {saving ? "Guardando…" : form.id ? "Guardar cambios" : "Añadir web"}
          </button>
          {form.id && (
            <button type="button" className="secondary-btn" onClick={() => setForm(EMPTY_FORM)}>
              Cancelar edición
            </button>
          )}
        </div>

        {previewError && <p className="status-message error">{previewError}</p>}
        {preview && (
          <div className="preview-box">
            <p>{preview.length} eventos encontrados (vista previa, máx. 8):</p>
            <ul>
              {preview.map((ev) => (
                <li key={ev.id}>
                  <strong>{ev.title}</strong> — {ev.dateText || "sin fecha detectada"}
                </li>
              ))}
            </ul>
          </div>
        )}
      </form>

      <h2>Webs actuales ({sites.length})</h2>
      <ul className="site-list">
        {sites.map((site) => (
          <li key={site.id}>
            <div>
              <strong>{site.name}</strong>
              <div className="site-url">{site.url}</div>
            </div>
            <div>
              <button className="secondary-btn" onClick={() => handleEditSite(site)}>
                Editar
              </button>
              <button className="secondary-btn danger" onClick={() => handleDeleteSite(site.id)}>
                Eliminar
              </button>
            </div>
          </li>
        ))}
      </ul>

      <a href="/">← Volver a los planes</a>
    </div>
  );
}
