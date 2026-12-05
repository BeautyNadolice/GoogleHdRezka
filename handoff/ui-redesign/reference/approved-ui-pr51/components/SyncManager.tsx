"use client";

import { useEffect, useState } from "react";

type Schedule = { enabled: boolean; mode: "interval" | "fixed"; intervalMinutes: number; times: string[]; startDate: string | null; weekdays: number[]; lastSchedulerCheckAt?: string | null; lastSchedulerDecision?: string | null };
type Log = { id: string; trigger: string; scheduledFor?: string | null; startedAt: string; finishedAt?: string | null; durationMs?: number | null; status: string; stage?: string; httpStatus?: number; found?: number; added?: number; updated?: number; total?: number; error?: string; diagnostics?: Record<string, unknown>; events?: Array<{at:string;stage:string;message:string;details?:Record<string,unknown>}> };

export default function SyncManager() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"settings" | "history">("settings");
  const [schedule, setSchedule] = useState<Schedule>({ enabled: true, mode: "interval", intervalMinutes: 15, times: ["10:00", "22:00"], startDate: null, weekdays: [0,1,2,3,4,5,6] });
  const [history, setHistory] = useState<Log[]>([]);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const weekdayLabels = ["Нд", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
  const visibleHistory = history.filter(log => { const day = new Date(log.startedAt).toLocaleDateString("en-CA", { timeZone: "Europe/Warsaw" }); return (!fromDate || day >= fromDate) && (!toDate || day <= toDate); });

  async function load() {
    const [settingsRes, historyRes] = await Promise.all([
      fetch("/api/sync/settings", { cache: "no-store" }),
      fetch("/api/sync/history", { cache: "no-store" })
    ]);
    if (settingsRes.ok) {
      const data = await settingsRes.json();
      if (data.schedule) setSchedule({
        enabled: data.schedule.enabled !== false,
        mode: data.schedule.mode === "interval" ? "interval" : "fixed",
        intervalMinutes: Number(data.schedule.intervalMinutes) || 15,
        times: Array.isArray(data.schedule.times) ? data.schedule.times : ["10:00", "22:00"],
        startDate: data.schedule.startDate || null,
        weekdays: Array.isArray(data.schedule.weekdays) ? data.schedule.weekdays : [0,1,2,3,4,5,6]
      });
    }
    if (historyRes.ok) {
      const data = await historyRes.json();
      setHistory(Array.isArray(data.history) ? data.history : []);
    }
  }

  async function show(which: "settings" | "history") {
    setTab(which); setMessage(""); setOpen(true);
    try { await load(); } catch { setMessage("Не вдалося завантажити дані."); }
  }

  async function save() {
    setSaving(true); setMessage("");
    try {
      const response = await fetch("/api/sync/settings", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(schedule)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Не вдалося зберегти налаштування.");
      setSchedule(data.schedule);
      setMessage("Налаштування збережено на сервері.");
      window.dispatchEvent(new Event("sync-settings-updated"));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Помилка збереження.");
    } finally { setSaving(false); }
  }

  async function runNow() {
    setRunning(true); setMessage("Запускаємо синхронізацію…");
    try {
      const response = await fetch("/api/sync/retry", { method: "POST" });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Синхронізація завершилася помилкою.");
      setMessage("Успішно: знайдено " + data.found + ", додано " + data.added + ", оновлено " + data.updated + ".");
      await load(); setTab("history");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не вдалося запустити синхронізацію.");
      await load().catch(() => undefined); setTab("history");
    } finally { setRunning(false); }
  }
  async function copy(value: unknown) {
    try { await navigator.clipboard.writeText(JSON.stringify(value, null, 2)); setMessage("Журнал скопійовано до буфера обміну."); }
    catch { setMessage("Не вдалося скопіювати журнал. Перевір дозвіл браузера."); }
  }

  return <>
    <div className="sync-manager-actions">
      <button className="connection-action" onClick={() => show("settings")}><svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v2m0 14v2m9-9h-2M5 12H3m15.4-6.4-1.4 1.4M7 17l-1.4 1.4m12.8 0L17 17M7 7 5.6 5.6" /></svg>Налаштування</button>
      <button className="connection-action" onClick={() => show("history")}><svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8m0-5v5h5m4-1v5l3 2" /></svg>Історія</button>
      <button className="connection-retry" onClick={runNow} disabled={running}><svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5m-4-5a8 8 0 0 1 13-2l2 2M4 17l2 2a8 8 0 0 0 13-2" /></svg>{running ? "Запускаємо…" : "Синхронізувати"}</button>
    </div>
    {open && <div className="modal-backdrop sync-tools-backdrop" onClick={() => setOpen(false)}>
      <div className="modal sync-tools-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div><span className="eyebrow">КЕРУВАННЯ ФОНОВОЮ СИНХРОНІЗАЦІЄЮ</span><h2>Синхронізація HDRezka</h2></div>
          <button className="close" onClick={() => setOpen(false)}>×</button>
        </div>
        <div className="sync-tabs">
          <button className={tab === "settings" ? "sync-tab active" : "sync-tab"} onClick={() => setTab("settings")}>Розклад</button>
          <button className={tab === "history" ? "sync-tab active" : "sync-tab"} onClick={() => setTab("history")}>Історія запусків</button>
        </div>
        {tab === "settings" ? <div className="sync-settings-form">
          <div className="sync-time-list">
            <strong>Автоматична синхронізація — Europe/Warsaw</strong>
            <p>Запуски виконуються двічі на день:</p>
            <div className="sync-time-row"><strong>10:00</strong></div>
                        <div className="sync-time-row"><strong>22:00</strong></div>
            <p className="modal-hint">Розклад фіксований і не змінюється через сайт.</p>
          </div>
        </div> : <div className="sync-history-panel">
          <div className="sync-history-toolbar"><span>{visibleHistory.length} записів · включно з плановими слотами</span><button className="secondary" onClick={() => copy(visibleHistory)}>Копіювати вибраний період</button><button className="secondary" onClick={() => copy(history)}>Копіювати все</button></div><div className="sync-history-toolbar"><label>З дати <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} /></label><label>До дати <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} /></label></div>
          {visibleHistory.length === 0 ? <div className="empty">Історія поки порожня: планових слотів не виявлено.</div> : visibleHistory.map(log => <details className="sync-history-item" key={log.id} open={expanded === log.id} onToggle={e => { if (e.currentTarget.open) setExpanded(log.id); }}>
            <summary>
              <span className={"sync-history-dot " + (log.status === "success" ? "ok" : log.status === "error" || log.status === "skipped" ? "bad" : "wait")}></span>
              <strong>{new Date(log.startedAt).toLocaleString("uk-UA", { timeZone: "Europe/Warsaw" })}</strong>
              <span>{log.status === "success" ? "Успішно" : log.status === "error" ? "Помилка" : log.status === "running" ? "Виконується" : log.status === "pending" ? "Очікується" : "Пропущено"}</span>
              <small>{log.durationMs == null ? "—" : (log.durationMs / 1000).toFixed(1) + " с"}</small>
            </summary>
            <div className="sync-log-details">
              <div>Тригер: {log.trigger} · Етап: {log.stage || "—"} · HTTP: {log.httpStatus ?? "—"}</div>{log.status === "pending" && <div className="sync-log-pending">Плановий слот ще не настав або перебуває в межах допустимого очікування.</div>}{log.status === "skipped" && <div className="sync-log-error">{log.error || "Запуск не виявлено. Причину не встановлено — Scheduler не підтвердив запуск."}</div>}{log.diagnostics?.source === "history_reconciliation" && <small>Це розрахунковий запис планового слота; реальний запит не підтверджено.</small>}
              {log.scheduledFor && <div>Заплановано: {new Date(log.scheduledFor).toLocaleString("uk-UA", { timeZone: "Europe/Warsaw" })}</div>}
              <div>Знайдено: {log.found ?? "—"} · Додано: {log.added ?? "—"} · Оновлено: {log.updated ?? "—"} · Усього: {log.total ?? "—"}</div>
              <div>Авторизація HDRezka: {log.diagnostics?.sessionAssessment === "authenticated_likely" ? "ймовірно підтверджена" : log.diagnostics?.sessionAssessment === "unauthenticated" ? "не авторизовано" : "не вдалося підтвердити"}</div>
              <div>DLE cookies: ID {log.diagnostics?.browserDleUserIdCookie ? "є" : "немає"} · пароль-cookie {log.diagnostics?.browserDlePasswordCookie ? "є" : "немає"} · токен {log.diagnostics?.browserDleUserTokenCookie ? "є" : "немає"}</div>
              <div>Список HDRezka: {log.diagnostics?.hasVideosavesList ? "виявлено" : "не виявлено"} · рядків: {String(log.diagnostics?.rowCount ?? "—")} · розібрано: {String(log.diagnostics?.parsedCount ?? "—")}</div>
              {log.error && <div className="sync-log-error">{log.error}</div>}
              {log.events?.length ? <div className="sync-audit-events"><strong>Етапи запиту ({log.events.length})</strong>{log.events.map((event, index) => <div key={index}><b>{new Date(event.at).toLocaleString("uk-UA", { timeZone: "Europe/Warsaw" })}</b> · {event.stage}: {event.message}{event.details && <pre>{JSON.stringify(event.details, null, 2)}</pre>}</div>)}</div> : null}
              <pre>{JSON.stringify(log, null, 2)}</pre>
              <button className="secondary" onClick={() => copy(log)}>Копіювати цей журнал</button>
            </div>
          </details>)}
        </div>}
        {message && <p className="sync-tools-message">{message}</p>}
      </div>
    </div>}
  </>;
}
