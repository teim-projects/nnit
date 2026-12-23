import React, { useState, useEffect } from "react";
import {
  MdCalendarMonth,
  MdRefresh,
  MdChevronLeft,
  MdChevronRight,
  MdToday,
  MdRemoveRedEye,
  MdClose,
  MdPerson,
  MdAssignment,
  MdBuild,
  MdFlag,
  MdEventAvailable,
  MdWarningAmber
} from "react-icons/md";

export default function AmcCalendarView({ baseApi, token, onViewContract }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date(2026, 7, 1)); // Default August 2026 or today
  const [viewMode, setViewMode] = useState("month"); // "month" | "week" | "list"
  const [selectedEvent, setSelectedEvent] = useState(null);

  const fetchCalendarEvents = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${baseApi}/api/amc/calendar-events/`, {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      if (res.ok) {
        const data = await res.json();
        setEvents(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Failed to load AMC Calendar events:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalendarEvents();
  }, [baseApi, token]);

  useEffect(() => {
    if (!selectedEvent) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSelectedEvent(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedEvent]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const goToday = () => {
    setCurrentDate(new Date());
  };

  // Generate Month Days Grid (35 or 42 cells)
  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const calendarCells = [];

  // Previous month overflow days
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const dayNum = prevMonthDays - i;
    const d = new Date(year, month - 1, dayNum);
    const dateStr = d.toISOString().split("T")[0];
    calendarCells.push({ date: d, dateStr, dayNum, isCurrentMonth: false });
  }

  // Current month days
  for (let d = 1; d <= totalDaysInMonth; d++) {
    const dateObj = new Date(year, month, d);
    const yearStr = dateObj.getFullYear();
    const monthStr = String(dateObj.getMonth() + 1).padStart(2, "0");
    const dayStr = String(d).padStart(2, "0");
    const dateStr = `${yearStr}-${monthStr}-${dayStr}`;
    calendarCells.push({ date: dateObj, dateStr, dayNum: d, isCurrentMonth: true });
  }

  // Next month overflow days to make grid multiple of 7
  const remainingCells = 7 - (calendarCells.length % 7);
  if (remainingCells < 7) {
    for (let i = 1; i <= remainingCells; i++) {
      const dateObj = new Date(year, month + 1, i);
      const dateStr = dateObj.toISOString().split("T")[0];
      calendarCells.push({ date: dateObj, dateStr, dayNum: i, isCurrentMonth: false });
    }
  }

  // Map events to date cells
  const getEventsForDate = (dateStr) => {
    return events.filter((evt) => {
      const evtStart = evt.start ? evt.start.split("T")[0] : "";
      return evtStart === dateStr;
    });
  };

  const formatDisplayDate = (dateStr) => {
    if (!dateStr) return "—";
    try {
      const parts = dateStr.split("T")[0].split("-");
      if (parts.length === 3) {
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        return `${parts[2]} ${months[parseInt(parts[1], 10) - 1]} ${parts[0]}`;
      }
    } catch (e) {}
    return dateStr;
  };

  const formatWeekday = (dateStr) => {
    if (!dateStr) return "";
    try {
      const parts = dateStr.split("T")[0].split("-");
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
        return d.toLocaleDateString("en-IN", { weekday: "long" });
      }
    } catch (e) {}
    return "";
  };

  const getEventTheme = (evt) => {
    const typeText = (evt?.extendedProps?.type || "").toLowerCase();
    if (typeText.includes("expir")) {
      return {
        header: "from-rose-50 via-pink-50/70 to-white border-rose-100/80",
        iconWrap: "bg-white border-rose-100 text-rose-500",
        dot: "bg-rose-400",
        pill: "bg-rose-100/80 text-rose-700 border-rose-200/60",
        dateBox: "bg-rose-50/55 border-rose-100",
        dateIcon: "bg-white text-rose-500 border-rose-100",
        dateText: "text-rose-900",
        btn: "bg-rose-100 hover:bg-rose-200/80 text-rose-800 border-rose-200/80",
        Icon: MdWarningAmber,
      };
    }
    if (typeText.includes("renew")) {
      return {
        header: "from-amber-50 via-orange-50/70 to-white border-amber-100/80",
        iconWrap: "bg-white border-amber-100 text-amber-500",
        dot: "bg-amber-400",
        pill: "bg-amber-100/80 text-amber-800 border-amber-200/60",
        dateBox: "bg-amber-50/55 border-amber-100",
        dateIcon: "bg-white text-amber-500 border-amber-100",
        dateText: "text-amber-900",
        btn: "bg-amber-100 hover:bg-amber-200/80 text-amber-800 border-amber-200/80",
        Icon: MdEventAvailable,
      };
    }
    if (typeText.includes("service visit") || typeText.includes("visit")) {
      return {
        header: "from-emerald-50 via-teal-50/70 to-white border-emerald-100/80",
        iconWrap: "bg-white border-emerald-100 text-emerald-500",
        dot: "bg-emerald-400",
        pill: "bg-emerald-100/80 text-emerald-700 border-emerald-200/60",
        dateBox: "bg-emerald-50/55 border-emerald-100",
        dateIcon: "bg-white text-emerald-500 border-emerald-100",
        dateText: "text-emerald-900",
        btn: "bg-emerald-100 hover:bg-emerald-200/80 text-emerald-800 border-emerald-200/80",
        Icon: MdEventAvailable,
      };
    }
    return {
      header: "from-sky-50 via-indigo-50/60 to-white border-indigo-100/80",
      iconWrap: "bg-white border-indigo-100 text-indigo-500",
      dot: "bg-indigo-400",
      pill: "bg-indigo-100/80 text-indigo-700 border-indigo-200/60",
      dateBox: "bg-indigo-50/45 border-indigo-100",
      dateIcon: "bg-white text-indigo-500 border-indigo-100",
      dateText: "text-slate-800",
      btn: "bg-indigo-100 hover:bg-indigo-200/80 text-indigo-700 border-indigo-200/80",
      Icon: MdCalendarMonth,
    };
  };

  const getStatusBadgeStyle = (status) => {
    const s = String(status || "").toLowerCase();
    if (s === "completed") return { pill: "bg-emerald-50 text-emerald-700 border-emerald-200/70", dot: "bg-emerald-400" };
    if (s === "in_progress") return { pill: "bg-indigo-50 text-indigo-700 border-indigo-200/70", dot: "bg-indigo-400" };
    if (s === "assigned" || s === "allocated") return { pill: "bg-sky-50 text-sky-700 border-sky-200/70", dot: "bg-sky-400" };
    if (s === "cancelled" || s === "expired") return { pill: "bg-rose-50 text-rose-700 border-rose-200/70", dot: "bg-rose-400" };
    if (s === "on_hold") return { pill: "bg-slate-100 text-slate-600 border-slate-200/80", dot: "bg-slate-400" };
    return { pill: "bg-amber-50 text-amber-700 border-amber-200/70", dot: "bg-amber-400" };
  };

  const formatStatusLabel = (status) => {
    if (!status) return "";
    return String(status)
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

  return (
    <div className="space-y-4">
      {/* Calendar Header Box */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              <MdCalendarMonth size={20} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-800 tracking-tight">AMC Service Calendar</h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Live interactive monthly schedule for service visits and contract expiries.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={fetchCalendarEvents}
              className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition"
            >
              <MdRefresh size={15} /> Refresh
            </button>
          </div>
        </div>

        {/* Calendar Control Toolbar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100">
          {/* Navigation Controls */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={prevMonth}
              className="p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition"
            >
              <MdChevronLeft size={18} />
            </button>
            <button
              onClick={nextMonth}
              className="p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition"
            >
              <MdChevronRight size={18} />
            </button>
            <button
              onClick={goToday}
              className="px-3 py-1.5 bg-indigo-100 text-indigo-700 hover:bg-indigo-200 rounded-lg text-xs font-bold transition flex items-center gap-1"
            >
              <MdToday size={14} /> Today
            </button>
          </div>

          {/* Month Title */}
          <h2 className="text-xl font-black text-indigo-700 tracking-tight">
            {monthNames[month]} <span className="text-indigo-400 font-bold">{year}</span>
          </h2>

          {/* View Mode Switcher */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl gap-1 text-xs font-bold">
            <button
              onClick={() => setViewMode("month")}
              className={`px-3 py-1 rounded-lg transition ${
                viewMode === "month" ? "bg-indigo-600 text-white shadow-2xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Month
            </button>
            <button
              onClick={() => setViewMode("week")}
              className={`px-3 py-1 rounded-lg transition ${
                viewMode === "week" ? "bg-indigo-600 text-white shadow-2xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Week
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`px-3 py-1 rounded-lg transition ${
                viewMode === "list" ? "bg-indigo-600 text-white shadow-2xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              List
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs font-bold text-slate-500">
            <div className="inline-block w-6 h-6 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mb-2"></div>
            <p>Loading Calendar Schedule...</p>
          </div>
        ) : viewMode === "list" ? (
          /* List View */
          <div className="space-y-2 max-h-[500px] overflow-y-auto p-1">
            {events.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No scheduled events found.</p>
            ) : (
              events.map((evt, i) => (
                <div
                  key={i}
                  onClick={() => setSelectedEvent(evt)}
                  className="p-3 bg-slate-50 border-l-4 border-indigo-600 rounded-lg flex items-center justify-between hover:bg-slate-100 transition cursor-pointer"
                  style={{ borderLeftColor: evt.backgroundColor || "#3b82f6" }}
                >
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      📅 {formatDisplayDate(evt.start)}
                    </span>
                    <h4 className="text-xs font-black text-slate-800">{evt.title}</h4>
                    <p className="text-[11px] text-slate-500">Customer: {evt.extendedProps?.customer || "—"}</p>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-full text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: evt.backgroundColor || "#3b82f6" }}
                  >
                    {evt.extendedProps?.type || "Visit"}
                  </span>
                </div>
              ))
            )}
          </div>
        ) : (
          /* Month Grid View */
          <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
            {/* Days Header */}
            <div className="grid grid-cols-7 bg-slate-100/80 border-b border-slate-200 text-center text-xs font-extrabold text-slate-700 py-2.5">
              {daysOfWeek.map((day) => (
                <div key={day}>{day}</div>
              ))}
            </div>

            {/* Grid Date Cells */}
            <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-slate-200 bg-slate-50/30 text-xs">
              {calendarCells.map((cell, idx) => {
                const dayEvents = getEventsForDate(cell.dateStr);
                const isTodayCell =
                  cell.date.toDateString() === new Date().toDateString();

                return (
                  <div
                    key={idx}
                    className={`min-h-[95px] p-1.5 flex flex-col justify-between transition ${
                      !cell.isCurrentMonth
                        ? "bg-slate-100/40 text-slate-400"
                        : isTodayCell
                        ? "bg-blue-50/40 font-bold"
                        : "bg-white text-slate-800"
                    }`}
                  >
                    <div className="flex justify-end mb-1">
                      <span
                        className={`text-[11px] font-bold w-5 h-5 flex items-center justify-center rounded-full ${
                          isTodayCell
                            ? "bg-indigo-600 text-white"
                            : "text-slate-600"
                        }`}
                      >
                        {cell.dayNum}
                      </span>
                    </div>

                    {/* Events Container */}
                    <div className="space-y-1 overflow-y-auto max-h-[70px]">
                      {dayEvents.map((evt, eIdx) => {
                        const bg = evt.backgroundColor || "#3b82f6";
                        return (
                          <div
                            key={eIdx}
                            onClick={() => setSelectedEvent(evt)}
                            className="px-2 py-1 rounded text-[10px] font-extrabold text-white truncate shadow-2xs cursor-pointer hover:opacity-90 transition"
                            style={{ backgroundColor: bg }}
                            title={evt.title}
                          >
                            {evt.title}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Legend Bar */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-bold pt-2 border-t border-slate-100 text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-blue-600"></span> Scheduled Service
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-600"></span> Service Visit
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-rose-600"></span> Contract Expiry
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-amber-500"></span> Renewal Due
          </span>
        </div>
      </div>

      {/* Event Details Popup Modal */}
      {selectedEvent && (() => {
        const theme = getEventTheme(selectedEvent);
        const ThemeIcon = theme.Icon;
        const ext = selectedEvent.extendedProps || {};
        const weekday = formatWeekday(selectedEvent.start);
        const statusStyle = getStatusBadgeStyle(ext.status);

        return (
          <div
            className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-900/25 backdrop-blur-[3px]"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedEvent(null);
            }}
          >
            <div className="bg-white rounded-3xl shadow-[0_24px_60px_-15px_rgba(15,23,42,0.18)] w-full max-w-md overflow-hidden border border-slate-200/70 animate-fadeIn">
              {/* Soft Pastel Header */}
              <div className={`bg-gradient-to-br ${theme.header} border-b px-6 pt-5 pb-4 flex items-start justify-between gap-3`}>
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className={`w-11 h-11 rounded-2xl border shadow-xs flex items-center justify-center shrink-0 mt-0.5 ${theme.iconWrap}`}>
                    <ThemeIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-semibold tracking-wide ${theme.pill}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${theme.dot}`} />
                      {ext.type || "AMC Event"}
                    </span>
                    <h3 className="text-[17px] font-bold text-slate-800 leading-snug mt-1.5 break-words">
                      {selectedEvent.title}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  aria-label="Close event details"
                  className="p-2 rounded-xl bg-white/90 hover:bg-slate-100 text-slate-400 hover:text-slate-700 border border-slate-200/70 shadow-2xs transition shrink-0"
                >
                  <MdClose size={17} />
                </button>
              </div>

              {/* Clean Airy Body */}
              <div className="px-6 py-5 bg-white space-y-4">
                {/* Soft Pastel Date Banner */}
                <div className={`rounded-2xl border px-4 py-3.5 flex items-center justify-between gap-3 ${theme.dateBox}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl border shadow-2xs flex items-center justify-center shrink-0 ${theme.dateIcon}`}>
                      <MdCalendarMonth size={18} />
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                        Scheduled Date
                      </span>
                      <p className={`text-sm font-bold leading-tight mt-0.5 ${theme.dateText}`}>
                        {formatDisplayDate(selectedEvent.start)}
                      </p>
                    </div>
                  </div>
                  {weekday && (
                    <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-white text-slate-600 border border-slate-200/70 shadow-2xs shrink-0">
                      {weekday}
                    </span>
                  )}
                </div>

                {/* Pastel Info Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-sky-50/45 rounded-2xl border border-sky-100/90 p-3.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      <MdPerson size={14} className="text-sky-500" />
                      Customer
                    </div>
                    <p className="text-sm font-semibold text-slate-800 mt-1.5 break-words">
                      {ext.customer || "—"}
                    </p>
                  </div>

                  <div className="bg-violet-50/45 rounded-2xl border border-violet-100/90 p-3.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      <MdAssignment size={14} className="text-violet-500" />
                      Contract ID
                    </div>
                    <p className="text-sm font-bold text-violet-700 mt-1.5 tracking-tight">
                      {ext.contract || "—"}
                    </p>
                  </div>

                  {ext.product && (
                    <div className="bg-teal-50/45 rounded-2xl border border-teal-100/90 p-3.5">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                        <MdBuild size={13} className="text-teal-500" />
                        Product / System
                      </div>
                      <p className="text-[13px] font-semibold text-slate-700 mt-1.5 break-words">
                        {ext.product}
                      </p>
                    </div>
                  )}

                  {ext.status && (
                    <div className="bg-slate-50/80 rounded-2xl border border-slate-100 p-3.5">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                        <MdFlag size={13} className="text-slate-400" />
                        Status
                      </div>
                      <div className="mt-2">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusStyle.pill}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                          {formatStatusLabel(ext.status)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Soft Pastel Footer */}
              <div className="bg-slate-50/70 px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-xs font-semibold transition"
                >
                  Close
                </button>
                {ext.contract_id_pk && (
                  <button
                    type="button"
                    onClick={() => {
                      const cId = ext.contract_id_pk;
                      setSelectedEvent(null);
                      onViewContract?.(cId);
                    }}
                    className={`px-4 py-2 rounded-xl border text-xs font-bold transition inline-flex items-center gap-1.5 shadow-2xs ${theme.btn}`}
                  >
                    <MdRemoveRedEye size={15} /> View AMC
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
