"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import SyncManager from "@/components/SyncManager";

type Entry = {
  id: number;
  title: string;
  original?: string;
  kind: string;
  status: string;
  season?: string;
  episode?: string;
  source: "HDRezka" | "Вручную";
  note?: string;
  rezkaId?: string; url?: string; poster?: string; date?: string; dubbing?: string; availableUpdate?: string; totalEpisodes?: string; sourceSite?: string;
};

function rezkaDateTimestamp(value?: string) {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(now);
  const current = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const base = new Date(Number(current.year), Number(current.month) - 1, Number(current.day));
  if (/^(сегодня|сьогодні|today)$/.test(normalized)) return base.getTime();
  if (/^(вчера|вчора|yesterday)$/.test(normalized)) return base.getTime() - 86400000;
  const match = normalized.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (match) return new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1])).getTime();
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

const statuses = ["Все", "Смотрю", "Новые серии", "Просмотрено", "На потом", "Жду перевод", "Жду следующий сезон", "Брошено"];
const statusLabels: Record<string,string> = {"Все":"Усі записи","Смотрю":"Дивлюся","Новые серии":"Нові серії","Просмотрено":"Переглянуто","На потом":"На потім","Жду перевод":"Очікую переклад","Жду следующий сезон":"Очікую наступний сезон","Брошено":"Не зацікавило"};
const kindLabels: Record<string,string> = {"Аниме":"Аніме","Дунхуа":"Дунхуа","Фильм":"Фільм","Сериал":"Серіал","Мультсериал":"Мультсеріал","Мультфильм":"Мультфільм","Другое":"Інше"};

const iconPaths: Record<string, string> = {
  play: "M8 5v14l11-7z", star: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z",
  check: "m5 12 4 4L19 6", clock: "M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  bookmark: "M6 4h12v17l-6-4-6 4V4Z", ban: "M5 5l14 14M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  layers: "m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5",
  chart: "M4 19V9m6 10V5m6 14v-7m6 7H2", film: "M4 4h16v16H4zM4 9h16M4 15h16M9 4v5m6-5v5m-6 6v6m6-6v6",
  tv: "M3 5h18v13H3zM8 21h8m-4-3v3", clapper: "M4 7h16v14H4zM4 7l2-4h16l-2 4H4Zm5-4 4 4m2-4 4 4",
  gamepad: "M6 11h4m-2-2v4m7-2h.01M18 11h.01M7 7h10a4 4 0 0 1 3.8 2.8l1 4A3 3 0 0 1 17 17l-2-2H9l-2 2a3 3 0 0 1-4.8-3.2l1-4A4 4 0 0 1 7 7Z",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4",
  rocket: "M4 16c-1 1-1 4-1 4s3 0 4-1l3-3-3-3-3 3Zm5-5 4 4c4-2 6-6 7-12-6 1-10 3-12 7l1 1Zm6-2h.01",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  plus: "M12 5v14m-7-7h14", settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v2m0 14v2m9-9h-2M5 12H3m15.4-6.4-1.4 1.4M7 17l-1.4 1.4m12.8 0L17 17M7 7 5.6 5.6",
  history: "M3 12a9 9 0 1 0 2.6-6.4L3 8m0-5v5h5m4-1v5l3 2", refresh: "M20 7v5h-5M4 17v-5h5m-4-5a8 8 0 0 1 13-2l2 2M4 17l2 2a8 8 0 0 0 13-2",
  info: "M12 11v5m0-8h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z", search: "m20 20-4.5-4.5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z",
  more: "M12 5h.01M12 12h.01M12 19h.01", library: "M4 4h16v16H4zM8 4v16m8-16v16"
};
function UiIcon({ name, className = "" }: { name: string; className?: string }) {
  return <svg className={`ui-icon ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={iconPaths[name] || iconPaths.grid} /></svg>;
}

export default function Home() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [active, setActive] = useState("Все");
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState("Все типы");
  const [sortMode, setSortMode] = useState("lastViewed");
  const [sourceFilter, setSourceFilter] = useState("Все источники");
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Partial<Entry>>({});
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("Аниме");
  const [status, setStatus] = useState("Смотрю");
  const [newUrl, setNewUrl] = useState("");
  const [newPoster, setNewPoster] = useState("");
  const [newSourceSite, setNewSourceSite] = useState("");
  const [newSeason, setNewSeason] = useState("");
  const [newEpisode, setNewEpisode] = useState("");
  const [newTotalEpisodes, setNewTotalEpisodes] = useState("");
  const [newDubbing, setNewDubbing] = useState("");
  const [metadataLoading, setMetadataLoading] = useState(false);
  const [metadataMessage, setMetadataMessage] = useState("");
  const [syncStatus, setSyncStatus] = useState("Загрузка библиотеки...");
  const [connectionStatus, setConnectionStatus] = useState<{
    googleConnected: boolean; hdrezkaConnected: boolean; checked: boolean;
    lastAttemptAt: string | null; lastSuccessAt: string | null; lastError: string | null;
    nextSyncAt: string | null; nextSyncTimes: string[]; lastResult: { found: number; added: number; updated: number; total: number } | null;
    syncSchedule?: { enabled: boolean; mode: "interval" | "fixed"; intervalMinutes: number; times: string[] } | null;
  }>({
    googleConnected: false, hdrezkaConnected: false, checked: false,
    lastAttemptAt: null, lastSuccessAt: null, lastError: null, nextSyncAt: null, nextSyncTimes: [], lastResult: null
  });
  const [retryingSync, setRetryingSync] = useState(false);
  const [retryMessage, setRetryMessage] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [libraryErrorMessage, setLibraryErrorMessage] = useState("");
  useEffect(() => {
    let cancelled = false;
    async function loadConnectionStatus(enrollGoogle = false) {
      try {
        if (enrollGoogle) {
          // Переносим refresh token в зашифрованное серверное хранилище, если Google уже подключён в этом браузере.
          await fetch("/api/sync/google", { method: "POST" }).catch(() => null);
        }
        const response = await fetch("/api/sync/status", { cache: "no-store" });
        const data = await response.json();
        if (!cancelled && response.ok) {
          setConnectionStatus({
            googleConnected: Boolean(data.googleConnected),
            hdrezkaConnected: Boolean(data.hdrezkaConnected),
            checked: true,
            lastAttemptAt: data.lastAttemptAt || null,
            lastSuccessAt: data.lastSuccessAt || null,
            lastError: data.lastError || null,
            nextSyncAt: data.nextSyncAt || null,
            nextSyncTimes: Array.isArray(data.nextSyncTimes) ? data.nextSyncTimes : (data.nextSyncAt ? [data.nextSyncAt] : []),
            lastResult: data.lastResult || null,
            syncSchedule: data.syncSchedule || null,
          });
        } else if (!cancelled) {
          setConnectionStatus(current => ({ ...current, checked: true }));
        }
      } catch {
        if (!cancelled) setConnectionStatus(current => ({ ...current, checked: true }));
      }
    }
    loadConnectionStatus(true);
    const interval = setInterval(() => loadConnectionStatus(false), 60000);
    const onScheduleUpdated = () => loadConnectionStatus(false);
    window.addEventListener("sync-settings-updated", onScheduleUpdated);
    return () => { cancelled = true; clearInterval(interval); window.removeEventListener("sync-settings-updated", onScheduleUpdated); };
  }, []);

  async function retryBackgroundSync() {
    setRetryingSync(true);
    setRetryMessage("");
    try {
      const response = await fetch("/api/sync/retry", { method: "POST" });
      const data = await response.json();
      if (!response.ok || !data.success) {
        const diagnostics = data.diagnostics
          ? ` Диагностика: host=${data.diagnostics.finalHost}, path=${data.diagnostics.finalPath}, title="${data.diagnostics.pageTitle}", HTML=${data.diagnostics.htmlLength}, list=${data.diagnostics.hasVideosavesList}, rows=${data.diagnostics.legacyRowCount}, titleLinks=${data.diagnostics.titleAnchorCount}, ids=${data.diagnostics.videosaveIdCount}, loginForms=${data.diagnostics.loginFormCount}, passwordFields=${data.diagnostics.passwordInputCount}, login=${data.diagnostics.looksLikeLoginPage}, challenge=${data.diagnostics.looksLikeChallengePage}, cookiesSent=[${(data.diagnostics.providedCookieNames || []).join(",")}], cookiesAfter=[${(data.diagnostics.browserCookieNames || []).join(",")}], sessionCookie=${data.diagnostics.sessionCookiePresent}, clearanceCookie=${data.diagnostics.clearanceCookiePresent}.`
          : "";
        throw new Error((data.error || "Повторная синхронизация не удалась.") + diagnostics);
      }
      setRetryMessage(`Успешно: найдено ${data.found}, додано ${data.added}, оновлено ${data.updated}.`);
      const statusResponse = await fetch("/api/sync/status", { cache: "no-store" });
      const statusData = await statusResponse.json();
      if (statusResponse.ok) setConnectionStatus(current => ({ ...current, ...statusData, checked: true }));
    } catch (error) {
      setRetryMessage(error instanceof Error ? error.message : "Не удалось повторить синхронизацию.");
      const statusResponse = await fetch("/api/sync/status", { cache: "no-store" }).catch(() => null);
      if (statusResponse?.ok) {
        const statusData = await statusResponse.json();
        setConnectionStatus(current => ({ ...current, ...statusData, checked: true }));
      }
    } finally {
      setRetryingSync(false);
    }
  }

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstLoad = useRef(true);

  useEffect(() => {
    async function loadLibrary() {
      try {
        const response = await fetch("/api/library", { cache: "no-store" });
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.error || ("Не удалось загрузить библиотеку (HTTP " + response.status + ")"));
        }

        const data = await response.json();

        if (Array.isArray(data.entries)) {
          // Пустая библиотека остаётся пустой: демонстрационные записи
          // не должны попадать в Google Drive вместо настоящих данных.
          setEntries(data.entries);
          setSyncStatus(
            data.entries.length > 0
              ? "Библиотека загружена из Google Drive"
              : "Библиотека пока пуста"
          );
        } else {
          throw new Error("Google Drive вернул данные в неверном формате.");
        }
        setLoaded(true);
        setLoadError(false);
        setLibraryErrorMessage("");
      } catch (error) {
        console.error(error);
        setEntries([]);
        const message = error instanceof Error ? error.message : "Не удалось загрузить библиотеку.";
        setLibraryErrorMessage(message);
        setSyncStatus("Не удалось загрузить библиотеку из Google Drive");
        setLoadError(true);
        // Не запускаем автосохранение при ошибке чтения:
        // это защищает существующую библиотеку от перезаписи пустыми данными.
      }
    }

    loadLibrary();
  }, []);

  const saveLibrary = useCallback(async (items: Entry[]) => {
    setSyncStatus("Сохранение...");
    try {
      const response = await fetch("/api/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries: items }),
      });

      if (!response.ok) throw new Error("Ошибка сохранения");

      setSyncStatus("Сохранено в Google Drive");
    } catch (error) {
      console.error(error);
      setSyncStatus("Ошибка сохранения");
    }
  }, []);

  useEffect(() => {
    if (!loaded) return;

    if (firstLoad.current) {
      firstLoad.current = false;
      saveLibrary(entries);
      return;
    }

    if (saveTimer.current) clearTimeout(saveTimer.current);

    saveTimer.current = setTimeout(() => {
      saveLibrary(entries);
    }, 700);

    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [entries, loaded, saveLibrary]);

  const filtered = useMemo(() => {
    const matchesKind = (item: Entry) => {
      if (kindFilter === "Все типы") return true;
      if (kindFilter === "Аниме") return ["Аниме", "Дунхуа"].includes(item.kind);
      if (kindFilter === "Фильмы") return item.kind === "Фильм";
      if (kindFilter === "Сериалы") return ["Сериал", "Мультсериал"].includes(item.kind);
      if (kindFilter === "Мультфильмы") return ["Мультфильм", "Мультсериал"].includes(item.kind);
      return true;
    };
    const result = entries.filter((item) => {
      const matchesStatus = active === "Все" || (active === "Новые серии" ? item.status === "Новые серии" || Boolean(item.availableUpdate) : item.status === active);
      const matchesSearch = `${item.title} ${item.original ?? ""}`.toLowerCase().includes(search.toLowerCase());
      const matchesSource = sourceFilter === "Все источники" || (sourceFilter === "HDRezka" && item.source === "HDRezka") || (sourceFilter === "Вручную" && item.source === "Вручную" && !item.sourceSite) || (sourceFilter === "Другие сайты" && item.source === "Вручную" && Boolean(item.sourceSite));
      return matchesStatus && matchesSearch && matchesKind(item) && matchesSource;
    });
    if (sortMode === "title") return result.sort((a, b) => a.title.localeCompare(b.title, "uk"));
    return result.sort((a, b) => {
      const aIsRezka = a.source === "HDRezka";
      const bIsRezka = b.source === "HDRezka";
      if (aIsRezka !== bIsRezka) return aIsRezka ? -1 : 1;
      if (aIsRezka && bIsRezka) {
        const aDate = rezkaDateTimestamp(a.date);
        const bDate = rezkaDateTimestamp(b.date);
        if (aDate !== null && bDate !== null && aDate !== bDate) return bDate - aDate;
        if (aDate !== null && bDate === null) return -1;
        if (aDate === null && bDate !== null) return 1;
        const aOrder = typeof (a as any).rezkaOrder === "number" ? (a as any).rezkaOrder : Number.MAX_SAFE_INTEGER;
        const bOrder = typeof (b as any).rezkaOrder === "number" ? (b as any).rezkaOrder : Number.MAX_SAFE_INTEGER;
        if (aOrder !== bOrder) return aOrder - bOrder;
      }
      return entries.indexOf(a) - entries.indexOf(b);
    });
  }, [entries, active, search, kindFilter, sortMode, sourceFilter]);

  function openEdit(item: Entry) { setEditingId(item.id); setEditForm({ ...item }); setShowAdd(true); }
  function openAdd() { setEditingId(null); setEditForm({}); setTitle(""); setKind("Аниме"); setStatus("Смотрю"); setNewUrl(""); setNewPoster(""); setNewSourceSite(""); setNewSeason(""); setNewEpisode(""); setNewTotalEpisodes(""); setNewDubbing(""); setMetadataMessage(""); setShowAdd(true); }
  function closeModal() { setShowAdd(false); setEditingId(null); setEditForm({}); }

  function saveEdit() {
    if (editingId === null || !editForm.title?.trim()) return;
    setEntries(current => current.map(item => item.id === editingId ? { ...item, ...editForm, title: editForm.title!.trim() } : item));
    closeModal();
  }

  function deleteManualEntry(item: Entry) {
    if (item.source !== "Вручную") return;
    const confirmed = window.confirm(`Видалити запис «${item.title}»? Цю дію неможливо скасувати.`);
    if (!confirmed) return;
    setEntries(current => current.filter(entry => entry.id !== item.id));
  }

  async function fetchMetadata() {
    if (!newUrl.trim()) return;
    setMetadataLoading(true);
    setMetadataMessage("");
    try {
      const response = await fetch("/api/metadata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: newUrl.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Не удалось получить данные.");
      setTitle(data.title || "");
      setNewUrl(data.url || newUrl.trim());
      setNewPoster(data.poster || "");
      setNewSourceSite(data.sourceSite || "");
      setNewSeason(data.season || "");
      setNewEpisode(data.episode || "");
      setNewTotalEpisodes(data.totalEpisodes || "");
      setNewDubbing(data.dubbing || "");
      if (data.kind && data.kind !== "Другое") setKind(data.kind);
      setMetadataMessage(data.poster
        ? "Назву та постер знайдено. Перевір дані перед додаванням."
        : "Назву знайдено, постер не виявлено — залишиться стандартна заглушка.");
    } catch (error) {
      setMetadataMessage(error instanceof Error ? error.message : "Не удалось получить данные. Заполни карточку вручную.");
    } finally {
      setMetadataLoading(false);
    }
  }

  function addEntry() {
    if (!title.trim()) return;

    setEntries((current) => [
      {
        id: Date.now(),
        title: title.trim(),
        kind,
        status,
        source: "Вручную",
        season: newSeason.trim() || undefined,
        episode: newEpisode.trim() || undefined,
        totalEpisodes: newTotalEpisodes.trim() || undefined,
        dubbing: newDubbing.trim() || undefined,
        url: newUrl.trim() || undefined,
        poster: newPoster.trim() || undefined,
        sourceSite: newSourceSite || (newUrl.trim() ? (() => { try { return new URL(newUrl.trim()).hostname.replace(/^www\./, ""); } catch { return ""; } })() : undefined),
        note: "Додано вручну",
      },
      ...current,
    ]);

    setTitle("");
    setNewUrl("");
    setNewPoster("");
    setNewSourceSite("");
    setNewSeason("");
    setNewEpisode("");
    setNewTotalEpisodes("");
    setNewDubbing("");
    setShowAdd(false);
    setActive("Все");
  }

  const watching = entries.filter((x) => x.status === "Смотрю").length;
  const completed = entries.filter((x) => x.status === "Просмотрено").length;
  const waiting = entries.filter((x) => x.status.startsWith("Жду")).length;
  const waitingSeason = entries.filter((x) => x.status === "Жду следующий сезон").length;
  const later = entries.filter((x) => x.status === "На потом").length;
  const newEpisodes = entries.filter((x) => x.status === "Новые серии" || Boolean(x.availableUpdate)).length;
  const dropped = entries.filter((x) => x.status === "Брошено").length;
  const typeStats = ["Аниме", "Дунхуа", "Фильм", "Сериал", "Мультсериал", "Мультфильм", "Другое"].map((type) => ({ type, count: entries.filter((x) => x.kind === type).length })).filter((x) => x.count > 0);
  const statusStats = statuses.filter((s) => s !== "Все").map((s) => ({ status: s, count: entries.filter((x) => s === "Новые серии" ? x.status === s || Boolean(x.availableUpdate) : x.status === s).length })).filter((x) => x.count > 0);
  const percent = (count: number) => entries.length ? (count / entries.length * 100).toLocaleString("uk-UA", { maximumFractionDigits: 1 }) + "%" : "0%";
  const typeGroups = [
    { type: "Аніме", count: entries.filter((x) => ["Аниме", "Дунхуа"].includes(x.kind)).length },
    { type: "Фільми", count: entries.filter((x) => x.kind === "Фильм").length },
    { type: "Серіали", count: entries.filter((x) => ["Сериал", "Мультсериал"].includes(x.kind)).length },
    { type: "Мультфільми", count: entries.filter((x) => x.kind === "Мультфильм").length },
  ].filter((x) => x.count > 0);

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">HD</div><div><strong>HDRezka</strong><span>TRACKER</span></div></div>
        <nav className="sidebar-nav" aria-label="Навігація бібліотеки">
          {statuses.filter((s) => s !== "Все").map((s) => (
            <button key={s} className={`nav-item ${active === s ? "selected" : ""}`} onClick={() => setActive(s)}>
              <span><UiIcon name={s === "Смотрю" ? "play" : s === "Новые серии" ? "star" : s === "Просмотрено" ? "check" : s === "На потом" ? "bookmark" : s === "Брошено" ? "ban" : "clock"} /></span>{statusLabels[s] || s}
            </button>
          ))}
          <div className="nav-divider" />
          <button className={`nav-item nav-all ${active === "Все" ? "selected" : ""}`} onClick={() => setActive("Все")}><span><UiIcon name="grid" /></span>Усі записи</button>
        </nav>
        <div className="sidebar-bottom"><span className={`status-dot ${connectionStatus.googleConnected ? "status-ok" : "status-error"}`} /><span className="drive-label">Google Drive</span><small>{connectionStatus.googleConnected ? "Підключено · бібліотека синхронізується" : "Не підключено"}</small></div>
      </aside>

      <section className="content">
        <header className="topbar desktop-hero">
          <div className="hero-heading"><div className="hero-icon"><UiIcon name="clapper" /></div><div><h1>Моя бібліотека</h1><p>Усе, що ти дивишся, плануєш і вже переглянув.</p></div></div>
          <div className="hero-actions"><button className="hero-add" onClick={openAdd} disabled={!loaded} aria-label="Додати тайтл"><UiIcon name="plus" />Додати тайтл</button><SyncManager /></div>
        </header>

        {loadError && connectionStatus.googleConnected && (
          <div className="empty" role="alert"><strong>Google Drive підключено, але бібліотеку не завантажено.</strong><p>{libraryErrorMessage || "Не вдалося прочитати library.json. Дані не змінено."}</p><button className="secondary" type="button" onClick={() => window.location.reload()}>Спробувати завантажити знову</button></div>
        )}

        <section className="connection-panel desktop-connections" aria-label="Стан підключення">
          <div className={`connection-item ${connectionStatus.hdrezkaConnected ? "is-connected" : "is-pending"}`}>
            <span className="connection-brand">HD</span><div><strong>HDRezka</strong><small>{connectionStatus.hdrezkaConnected ? "Авторизовано" : "Очікує авторизації через Brave"}</small></div>
            <span className={`connection-badge ${connectionStatus.hdrezkaConnected ? "good" : "pending"}`}>{connectionStatus.hdrezkaConnected ? "✓ Авторизовано" : "Очікує"}</span>
          </div>
          <div className={`connection-item ${connectionStatus.googleConnected ? "is-connected" : "is-disconnected"}`}>
            <span className="drive-mark" aria-hidden="true"><i></i><b></b><em></em></span><div><strong>Сховище (Google Drive)</strong><small>{connectionStatus.googleConnected ? "Бібліотека зберігається у хмарі" : "Підключи Google Drive для збереження"}</small></div>
            {connectionStatus.googleConnected ? <span className="connection-badge good">✓ Підключено</span> : <button className="connection-action" onClick={() => { window.location.href = "/api/auth/google"; }}>Підключити</button>}
          </div>
          <div className="last-sync"><span><UiIcon name="info" /></span><div><small>Остання синхронізація</small><strong>{connectionStatus.lastSuccessAt ? new Date(connectionStatus.lastSuccessAt).toLocaleString("uk-UA", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "Ще не виконувалась"}</strong></div><b>{connectionStatus.lastError ? "!" : connectionStatus.lastSuccessAt ? "✓" : "·"}</b></div>
        </section>

        <section className="stats desktop-stats" aria-label="Статистика бібліотеки">
          <div className="stat-card stat-watch"><span className="stat-icon"><UiIcon name="play" /></span><div><label>Дивлюся</label><strong>{watching}</strong></div></div>
          <div className="stat-card stat-new"><span className="stat-icon"><UiIcon name="star" /></span><div><label>Нові серії</label><strong>{newEpisodes}</strong></div></div>
          <div className="stat-card stat-done"><span className="stat-icon"><UiIcon name="check" /></span><div><label>Переглянуто</label><strong>{completed}</strong></div></div>
          <div className="stat-card stat-wait"><span className="stat-icon"><UiIcon name="clock" /></span><div><label>Очікую нові серії</label><strong>{waiting}</strong></div></div>
          <div className="stat-card stat-later"><span className="stat-icon"><UiIcon name="bookmark" /></span><div><label>На потім</label><strong>{later}</strong></div></div>
          <div className="stat-card stat-dropped"><span className="stat-icon"><UiIcon name="ban" /></span><div><label>Не зацікавило</label><strong>{dropped}</strong></div></div>
          <div className="stat-card stat-total"><span className="stat-icon"><UiIcon name="layers" /></span><div><label>Усього</label><strong>{entries.length}</strong></div></div>
        </section>

        <section className="desktop-overview" aria-label="Огляд бібліотеки">
          <div className="stats-breakdown-card"><h3><span className="overview-icon"><UiIcon name="chart" /></span>Розподіл за статусом</h3>
            {statusStats.length ? statusStats.map((item,index)=><div className="stats-row" key={item.status}><i className={`status-swatch swatch-${index%6}`}/><span>{statusLabels[item.status]||item.status}</span><strong>{item.count}</strong><small>({percent(item.count)})</small></div>):<small>Записів немає</small>}
          </div>
          <div className="stats-breakdown-card"><h3><span className="overview-icon"><UiIcon name="layers" /></span>Розподіл за типом контенту</h3>
            {typeGroups.length ? typeGroups.map((item,index)=><div className="stats-row" key={item.type}><i className={`type-swatch type-${index}`}><UiIcon name={["tv","film","clapper","gamepad"][index]} /></i><span>{item.type}</span><strong>{item.count}</strong><small>({percent(item.count)})</small></div>):<small>Записів немає</small>}
          </div>
          <div className="overview-teasers">
            <button className="overview-teaser" onClick={()=>setActive("Новые серии")}><span className="teaser-icon update"><UiIcon name="bell" /></span><span><strong>Оновлення</strong><small>{newEpisodes} тайтлів мають нові серії</small></span><b>›</b></button>
            <button className="overview-teaser" onClick={()=>setActive("Жду следующий сезон")}><span className="teaser-icon continuation"><UiIcon name="rocket" /></span><span><strong>Продовження</strong><small>{waitingSeason} тайтлів очікують наступний сезон</small></span><b>›</b></button>
          </div>
        </section>

        <div className="section-head library-heading">
          <div className="library-title"><span className="library-title-icon"><UiIcon name="library" /></span><div><h2>{active === "Все" ? "Бібліотека" : statusLabels[active] || active} <em>({entries.length})</em></h2><span>{filtered.length} тайтлів</span></div></div>
          <div className="library-controls">
            <select className="library-select" aria-label="Фільтр за типом" value={kindFilter} onChange={(e)=>setKindFilter(e.target.value)}><option value="Все типы">Усі типи</option><option value="Аниме">Аніме</option><option value="Фильмы">Фільми</option><option value="Сериалы">Серіали</option><option value="Мультфильмы">Мультфільми</option></select>
            <select className="library-select" aria-label="Джерело додавання" value={sourceFilter} onChange={(e)=>setSourceFilter(e.target.value)}><option value="Все источники">Усі джерела</option><option value="HDRezka">HDRezka</option><option value="Вручную">Вручну</option><option value="Другие сайты">Інші сайти</option></select>
            <select className="library-select" aria-label="Сортування" value={sortMode} onChange={(e)=>setSortMode(e.target.value)}><option value="lastViewed">Нещодавно переглянуті</option><option value="title">За назвою</option></select>
            <input className="search" placeholder="⌕  Пошук за назвою..." value={search} onChange={(e)=>setSearch(e.target.value)} />
          </div>
        </div>

        <div className="desktop-table-wrap"><table className="library-table">
          <thead><tr><th>Назва</th><th>Тип</th><th>Статус</th><th>Сезон / Серія</th><th>Оновлення</th><th aria-label="Дії"></th></tr></thead>
          <tbody>
            {filtered.map((item)=><tr key={item.id}>
              <td><div className="table-title-cell">{item.poster?<img className="table-poster" src={item.poster} alt="" loading="lazy"/>:<div className={`table-poster poster-placeholder ${item.kind==="Дунхуа"?"poster-blue":""}`}><UiIcon name="star" /></div>}<div><strong>{item.title}</strong><small>{item.original||item.sourceSite||(item.source==="HDRezka"?"HDRezka":"Додано вручну")}{item.date?" · "+item.date:""}</small></div></div></td>
              <td><span className="table-kind">{kindLabels[item.kind]||item.kind}</span></td>
              <td><span className={`table-status ${item.status==="Смотрю"?"watching":item.status==="Новые серии"||item.availableUpdate?"new":item.status==="Просмотрено"?"done":item.status.startsWith("Жду")?"waiting":item.status==="Брошено"?"dropped":"later"}`}><UiIcon name={item.status==="Смотрю"?"play":item.status==="Новые серии"||item.availableUpdate?"star":item.status==="Просмотрено"?"check":item.status==="Брошено"?"ban":"clock"}/>{statusLabels[item.status]||item.status}</span></td>
              <td>{[item.season,item.episode].filter(Boolean).join(" · ")||"—"}{item.totalEpisodes?" / "+item.totalEpisodes+" серій":""}</td><td>{item.availableUpdate||item.date||"—"}</td><td><button className="row-menu" onClick={()=>openEdit(item)} aria-label={`Редагувати ${item.title}`}><UiIcon name="more" /></button></td>
            </tr>)}
            {filtered.length===0&&<tr><td colSpan={6}><div className="table-empty">{entries.length===0?"Бібліотека поки порожня. Додай перший тайтл.":"Нічого не знайдено. Зміни пошук або фільтри."}</div></td></tr>}
          </tbody>
        </table></div>

      </section>

      {showAdd && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <span className="eyebrow">{editingId === null ? "НОВИЙ ЗАПИС" : "РЕДАГУВАННЯ"}</span>
                <h2>{editingId === null ? "Добавить тайтл" : "Редагувати тайтл"}</h2>
              </div>
              <button className="close" onClick={closeModal}>×</button>
            </div>

            {editingId === null && (
              <>
                <label>
                  Посилання на сторінку тайтлу
                  <input value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="Встав посилання з іншого сайту" />
                </label>
                <button className="secondary full metadata-button" type="button" onClick={fetchMetadata} disabled={!newUrl.trim() || metadataLoading}>
                  {metadataLoading ? "Отримую дані зі сторінки..." : "Завантажити дані за посиланням"}
                </button>
                {metadataMessage && <p className="metadata-message">{metadataMessage}</p>}
              </>
            )}
            <label>
              Назва
              <input
                autoFocus
                value={editingId === null ? title : (editForm.title || "")}
                onChange={(e) => editingId === null ? setTitle(e.target.value) : setEditForm({...editForm,title:e.target.value})}
                placeholder="Наприклад, назва аніме"
              />
            </label>
            {editingId === null && (
              <label>Постер (можна залишити порожнім)<input value={newPoster} onChange={(e) => setNewPoster(e.target.value)} placeholder="Посилання на постер — необов’язково" /></label>
            )}

            <div className="form-row">
              <label>
                Тип
                <select value={editingId === null ? kind : (editForm.kind || kind)} onChange={(e) => editingId === null ? setKind(e.target.value) : setEditForm({...editForm,kind:e.target.value})}>
                  <option value="Аниме">Аніме</option>
                  <option value="Дунхуа">Дунхуа</option>
                  <option value="Мультсериал">Мультсеріал</option>
                  <option value="Фильм">Фільм</option>
                  <option value="Сериал">Серіал</option>
                  <option value="Другое">Інше</option>
                </select>
              </label>

              <label>
                Статус
                <select value={editingId === null ? status : (editForm.status || status)} onChange={(e) => editingId === null ? setStatus(e.target.value) : setEditForm({...editForm,status:e.target.value})}>
                  {statuses.filter((s) => s !== "Все" && s !== "Новые серии").map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>

            {editingId === null && (
              <>
                <div className="form-row">
                  <label>Сезон<input value={newSeason} onChange={e => setNewSeason(e.target.value)} placeholder="Например, 1 сезон" /></label>
                  <label>Поточна серія<input value={newEpisode} onChange={e => setNewEpisode(e.target.value)} placeholder="Наприклад, 5 серія" /></label>
                </div>
                <div className="form-row">
                  <label>Усього серій<input value={newTotalEpisodes} onChange={e => setNewTotalEpisodes(e.target.value)} placeholder="Якщо відомо" /></label>
                  <label>Озвучення / переклад<input value={newDubbing} onChange={e => setNewDubbing(e.target.value)} placeholder="Якщо відомо" /></label>
                </div>
              </>
            )}
            {editingId !== null && <>
              <div className="form-row">
                <label>Сезон<input value={editForm.season || ""} onChange={e => setEditForm({...editForm,season:e.target.value})} placeholder="2 сезон" /></label>
                <label>Поточна серія<input value={editForm.episode || ""} onChange={e => setEditForm({...editForm,episode:e.target.value})} placeholder="5 серія" /></label>
              </div>
              <label>Усього серій (якщо відомо)<input value={editForm.totalEpisodes || ""} onChange={e => setEditForm({...editForm,totalEpisodes:e.target.value})} placeholder="12" /></label>
              <label>Постер (посилання)<input value={editForm.poster || ""} onChange={e => setEditForm({...editForm,poster:e.target.value})} placeholder="https://..." /></label>
              <label>Посилання на сторінку<input value={editForm.url || ""} onChange={e => setEditForm({...editForm,url:e.target.value})} placeholder="https://rezka.ag/..." /></label>
              <label>Озвучення / переклад<input value={editForm.dubbing || ""} onChange={e => setEditForm({...editForm,dubbing:e.target.value})} /></label>
            </>}
            <p className="modal-hint">Зміни зберігаються в Google Drive.</p>
            <div className="modal-actions">
              <button className="secondary full" type="button" onClick={closeModal}>Скасувати</button>
              {editingId === null
                ? <button className="primary full" onClick={addEntry} disabled={!title.trim()}>Додати до бібліотеки</button>
                : <button className="primary full" onClick={saveEdit} disabled={!editForm.title?.trim()}>Зберегти зміни</button>}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
