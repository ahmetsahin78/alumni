"use client";

import { useState, useEffect } from "react";
import { Check, ExternalLink, Plus, X } from "lucide-react";

const MOCK_EVENTS = [
  {
    id: "event-1",
    title: "2026 Geleneksel Beyazıt Mezunlar Buluşması & Kariyer Günü",
    description: "İstanbul Üniversitesi tarihi Beyazıt Kampüsü'nde tüm dönemlerden mezunlarımız ve öğrencilerimiz bir araya geliyor. Rektörlük bahçesinde kokteyl, sektör panelleri ve networking oturumları.",
    location: "Beyazıt Kampüsü Rektörlük Bahçesi, İstanbul",
    eventDate: "2026-10-15T14:00:00Z",
    isOnline: false,
    maxAttendees: 500,
    organizer: {
      profile: { firstName: "Sistem", lastName: "Yöneticisi" },
    },
    _count: { rsvps: 184 },
  },
  {
    id: "event-2",
    title: "Webinar: Küresel Yazılım Kariyeri ve Yurt Dışı Fırsatları",
    description: "Avrupa ve Amerika'da çalışan mezunlarımız, uluslararası teknoloji şirketlerine başvuru süreçlerini, teknik mülakat hazırlıklarını ve çalışma vizelerini anlatıyor.",
    location: "Online / Google Meet",
    eventDate: "2026-12-03T19:00:00Z",
    isOnline: true,
    meetingUrl: "https://meet.google.com/xyz-alumni-talk",
    maxAttendees: 250,
    organizer: {
      profile: { firstName: "Ahmet", lastName: "Yılmaz" },
    },
    _count: { rsvps: 92 },
  },
  {
    id: "event-3",
    title: "Hukuk mezunları yılbaşı kahvaltısı",
    description: "Hukuk Fakültesi mezunları ve son sınıf öğrencileri için Beyazıt'ta sabah kahvaltısı. Staj ve avukatlık stajı üzerine sohbet.",
    location: "Beyazıt Kampüsü Kongre Merkezi, İstanbul",
    eventDate: "2027-01-16T07:00:00Z",
    isOnline: false,
    maxAttendees: 80,
    organizer: {
      profile: { firstName: "Elif", lastName: "Aydın" },
    },
    _count: { rsvps: 34 },
  },
];

const EMPTY_EVENT = {
  title: "",
  description: "",
  location: "",
  eventDate: "",
  isOnline: false,
  meetingUrl: "",
  maxAttendees: "",
};

function EventRow({
  event,
  isAttending,
  past,
  onRsvp,
}: {
  event: any;
  isAttending: boolean;
  past: boolean;
  onRsvp: () => void;
}) {
  const date = new Date(event.eventDate);
  const valid = !Number.isNaN(date.getTime());
  const day = valid ? date.toLocaleDateString("tr-TR", { day: "numeric" }) : "—";
  const month = valid ? date.toLocaleDateString("tr-TR", { month: "short" }) : "";
  const time = valid ? date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) : "—";
  const fullDate = valid
    ? date.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })
    : "Tarih belirtilmedi";

  const count = Number(event._count?.rsvps ?? 0);
  const capacity = Number(event.maxAttendees) || 0;
  const ratio = capacity > 0 ? Math.min(100, Math.round((count / capacity) * 100)) : 0;
  const place = event.isOnline ? "Çevrim içi" : event.location || "Yer belirtilmedi";

  return (
    <li className={`flex gap-4 p-4 sm:p-5 ${past ? "text-muted" : ""}`}>
      <time
        dateTime={valid ? date.toISOString() : undefined}
        title={fullDate}
        className="flex w-14 shrink-0 flex-col items-center justify-center self-start rounded-control bg-raised py-2"
      >
        <span className={`text-[24px] font-semibold leading-none tabular-nums ${past ? "text-muted" : "text-ink"}`}>
          {day}
        </span>
        <span className="mt-1 text-[12px] text-muted">{month}</span>
      </time>

      <div className="flex min-w-0 flex-1 flex-col gap-3 md:flex-row md:items-start md:gap-6">
        <div className="min-w-0 flex-1">
          <h3 className={`text-[16px] font-semibold leading-snug ${past ? "text-muted" : "text-ink"}`}>
            {event.title}
          </h3>
          <p className="mt-0.5 text-[13px] text-muted">
            {place} · {time}
            {event.isOnline && event.location && event.location !== place ? ` · ${event.location}` : ""}
          </p>
          {event.description && (
            <p className={`mt-1.5 line-clamp-2 text-sm ${past ? "text-muted" : "text-ink"}`}>{event.description}</p>
          )}
          {!past && event.meetingUrl && (
            <a
              href={event.meetingUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline"
            >
              Toplantıya katıl <ExternalLink size={16} strokeWidth={1.6} aria-hidden="true" />
            </a>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3 md:w-56 md:flex-col md:items-stretch">
          <div className="min-w-[140px] flex-1">
            <p className="text-[13px] tabular-nums text-muted">
              <span className={past ? "" : "font-medium text-ink"}>{count}</span>
              {capacity > 0 ? ` / ${capacity} kişi` : " kişi"}
            </p>
            {capacity > 0 && (
              <div
                className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-accent-track"
                role="progressbar"
                aria-label="Doluluk"
                aria-valuemin={0}
                aria-valuemax={capacity}
                aria-valuenow={count}
              >
                <div className="h-full rounded-full bg-accent" style={{ width: `${ratio}%` }} />
              </div>
            )}
          </div>
          {!past && (
            <button
              type="button"
              onClick={onRsvp}
              aria-pressed={isAttending}
              className={isAttending ? "btn-secondary btn-sm" : "btn-primary btn-sm"}
            >
              {isAttending ? (
                <>
                  <Check size={16} strokeWidth={1.6} aria-hidden="true" /> Katılıyorsun
                </>
              ) : (
                "Katılacağım"
              )}
            </button>
          )}
          {past && isAttending && <span className="pill-neutral">Katıldın</span>}
        </div>
      </div>
    </li>
  );
}

export default function EventsPage() {
  const [events, setEvents] = useState<any[]>(MOCK_EVENTS);
  const [myRsvps, setMyRsvps] = useState<Record<string, string>>({ "event-1": "ATTENDING" });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newEvent, setNewEvent] = useState(EMPTY_EVENT);

  const handleRsvp = (eventId: string, status: "ATTENDING" | "MAYBE") => {
    setMyRsvps((prev) => ({ ...prev, [eventId]: status }));
    setEvents((prev) =>
      prev.map((e) => {
        if (e.id === eventId) {
          return {
            ...e,
            _count: {
              ...e._count,
              rsvps: myRsvps[eventId] === "ATTENDING" ? e._count.rsvps : e._count.rsvps + 1,
            },
          };
        }
        return e;
      })
    );
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const created = {
      id: `event-${Date.now()}`,
      ...newEvent,
      _count: { rsvps: 1 },
      organizer: { profile: { firstName: "Ben", lastName: "(Siz)" } },
    };
    setEvents([created, ...events]);
    setIsModalOpen(false);
    setNewEvent(EMPTY_EVENT);
  };

  useEffect(() => {
    if (!isModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isModalOpen]);

  const now = Date.now();
  const timeOf = (e: any) => new Date(e.eventDate).getTime() || 0;
  const upcoming = events.filter((e) => timeOf(e) >= now).sort((a, b) => timeOf(a) - timeOf(b));
  const past = events.filter((e) => timeOf(e) < now).sort((a, b) => timeOf(b) - timeOf(a));

  return (
    <div className="space-y-gap">
      <header className="page-head !mb-0">
        <div>
          <h1 className="page-title">Etkinlikler</h1>
          <p className="page-sub">Buluşmalar, seminerler ve çevrim içi oturumlar. Katılacağını işaretle, yerini ayır.</p>
        </div>
        <button type="button" onClick={() => setIsModalOpen(true)} className="btn-secondary">
          <Plus size={16} strokeWidth={1.6} aria-hidden="true" /> Etkinlik ekle
        </button>
      </header>

      <section aria-labelledby="upcoming-title">
        <h2 id="upcoming-title" className="section-title mb-3">
          Yaklaşan etkinlikler
        </h2>
        <div className="card">
          {upcoming.length === 0 ? (
            <div className="card-pad flex flex-col items-start gap-3">
              <p className="text-sm text-ink">Yaklaşan etkinlik yok. İlk buluşmayı sen planla.</p>
              <button type="button" onClick={() => setIsModalOpen(true)} className="btn-secondary btn-sm">
                Etkinlik ekle
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-rule">
              {upcoming.map((event) => (
                <EventRow
                  key={event.id}
                  event={event}
                  past={false}
                  isAttending={myRsvps[event.id] === "ATTENDING"}
                  onRsvp={() => handleRsvp(event.id, "ATTENDING")}
                />
              ))}
            </ul>
          )}
        </div>
      </section>

      {past.length > 0 && (
        <section aria-labelledby="past-title">
          <h2 id="past-title" className="section-title mb-3 text-muted">
            Geçmiş etkinlikler
          </h2>
          <div className="card">
            <ul className="divide-y divide-rule">
              {past.map((event) => (
                <EventRow
                  key={event.id}
                  event={event}
                  past
                  isAttending={myRsvps[event.id] === "ATTENDING"}
                  onRsvp={() => handleRsvp(event.id, "ATTENDING")}
                />
              ))}
            </ul>
          </div>
        </section>
      )}

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-form-title"
            className="card card-pad max-h-[90vh] w-full max-w-lg overflow-y-auto"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <h2 id="event-form-title" className="section-title">
                Yeni etkinlik
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="btn-ghost btn-sm"
                aria-label="Kapat"
              >
                <X size={16} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-4">
              <div>
                <label htmlFor="event-title" className="label">
                  Etkinlik adı
                </label>
                <input
                  id="event-title"
                  type="text"
                  required
                  value={newEvent.title}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                  placeholder="Örn. 2026 Mühendislik mezunları zirvesi"
                  className="input"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="event-date" className="label">
                    Tarih ve saat
                  </label>
                  <input
                    id="event-date"
                    type="datetime-local"
                    required
                    value={newEvent.eventDate}
                    onChange={(e) => setNewEvent({ ...newEvent, eventDate: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor="event-capacity" className="label">
                    Kontenjan
                  </label>
                  <input
                    id="event-capacity"
                    type="number"
                    min={1}
                    aria-describedby="event-capacity-hint"
                    value={newEvent.maxAttendees}
                    onChange={(e) => setNewEvent({ ...newEvent, maxAttendees: e.target.value })}
                    placeholder="Örn. 100"
                    className="input"
                  />
                  <p id="event-capacity-hint" className="hint">
                    Boş bırakırsan sınır olmaz
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="event-location" className="label">
                  Yer veya çevrim içi platform
                </label>
                <input
                  id="event-location"
                  type="text"
                  required
                  value={newEvent.location}
                  onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
                  placeholder="Örn. Beyazıt Kampüsü Kongre Merkezi veya Zoom"
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="event-description" className="label">
                  Açıklama
                </label>
                <textarea
                  id="event-description"
                  required
                  rows={3}
                  value={newEvent.description}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                  placeholder="Gündem, konuşmacılar"
                  className="input"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-ghost">
                  Vazgeç
                </button>
                <button type="submit" className="btn-primary">
                  Etkinliği oluştur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
