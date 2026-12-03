"use client";

/**
 * Profilim (/me) — giriş yapan kullanıcıya özel sayfa.
 *   GET   /api/auth/me   -> kendi bilgilerim
 *   PATCH /api/auth/me   -> profilimi düzenle
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import Avatar from "@/components/Avatar";
import { api } from "@/lib/api";
import { ROLE_LABEL, displayName, useAuth } from "@/lib/auth";

interface Me {
  id: string;
  email: string;
  name: string | null;
  role: keyof typeof ROLE_LABEL;
  isVerified: boolean;
  department: string | null;
  graduationYear: number | null;
  company: string | null;
  createdAt: string;
  avatarUrl?: string | null;
  profile: {
    firstName: string;
    lastName: string;
    headline: string | null;
    bio: string | null;
    location: string | null;
    linkedinUrl: string | null;
    isMentor: boolean;
    mentorshipTopics: string | null;
  } | null;
  _count?: { jobPostings: number; applications: number };
}

const FIELDS = ["firstName", "lastName", "headline", "company", "location", "bio", "linkedinUrl", "mentorshipTopics"] as const;
type Field = (typeof FIELDS)[number];

function MePage() {
  const { refresh } = useAuth();
  const [me, setMe] = useState<Me | null>(null);
  const [form, setForm] = useState<Record<Field, string>>({} as Record<Field, string>);
  const [isMentor, setIsMentor] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const load = async () => {
    const res = await api.get("/auth/me");
    const data: Me = res.data.data;
    setMe(data);
    setIsMentor(Boolean(data.profile?.isMentor));
    setForm({
      firstName: data.profile?.firstName ?? "",
      lastName: data.profile?.lastName ?? "",
      headline: data.profile?.headline ?? "",
      company: data.company ?? "",
      location: data.profile?.location ?? "",
      bio: data.profile?.bio ?? "",
      linkedinUrl: data.profile?.linkedinUrl ?? "",
      mentorshipTopics: data.profile?.mentorshipTopics ?? "",
    });
  };

  useEffect(() => {
    load().catch(() => setMessage({ type: "error", text: "Profil yüklenemedi. Sunucu çalışıyor mu?" }));
    if (new URLSearchParams(window.location.search).get("welcome")) {
      setMessage({ type: "success", text: "Hoş geldin! Hesabın oluşturuldu, profilini tamamlayabilirsin." });
    }
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFieldErrors({});
    try {
      await api.patch("/auth/me", { ...form, isMentor });
      await load();
      await refresh();
      setEditing(false);
      setMessage({ type: "success", text: "Profilin güncellendi." });
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.fields) setFieldErrors(data.fields);
      setMessage({ type: "error", text: data?.fields ? "Bazı alanlar hatalı." : data?.error || "Kaydedilemedi." });
    } finally {
      setSaving(false);
    }
  };

  if (!me) {
    return (
      <div className="card card-pad text-sm text-muted" role="status">
        {message?.text ?? "Yükleniyor…"}
      </div>
    );
  }

  const name = displayName(me);
  const set = (k: Field) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));
  const err = (k: string) =>
    fieldErrors[k] ? (
      <p id={`${k}-error`} className="field-error">
        {fieldErrors[k]}
      </p>
    ) : null;

  return (
    <div className="flex flex-col gap-gap">
      {message && (
        <div role={message.type === "error" ? "alert" : "status"} className={`alert alert-${message.type}`}>
          {message.text}
        </div>
      )}

      <section className="card" aria-labelledby="me-title">
        <div className="flex flex-wrap items-center gap-4 p-6 max-sm:p-4">
          <Avatar name={name} size={64} src={me.avatarUrl} />
          <div className="min-w-[220px] flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 id="me-title" className="text-[22px] font-bold text-ink">
                {name}
              </h1>
              <span className="pill-accent">{ROLE_LABEL[me.role]}</span>
              {me.isVerified ? (
                <span className="pill-positive">Doğrulanmış</span>
              ) : (
                <span className="pill-warning">Doğrulama bekliyor</span>
              )}
            </div>
            <p className="mt-0.5 text-[15px] text-ink">{me.profile?.headline || "Başlık eklenmemiş"}</p>
            <p className="mt-0.5 text-[13px] text-muted">
              {[me.department, me.graduationYear && `${me.graduationYear}`, me.company, me.profile?.location]
                .filter(Boolean)
                .join(" · ") || "—"}
            </p>
          </div>
          {!editing && (
            <button type="button" className="btn-secondary" onClick={() => setEditing(true)}>
              Profili düzenle
            </button>
          )}
        </div>
        <dl className="grid grid-cols-2 border-t border-rule sm:grid-cols-4">
          <div className="px-6 py-4 max-sm:px-4">
            <dt className="text-[13px] text-muted">E-posta</dt>
            <dd className="mt-0.5 truncate text-sm text-ink">{me.email}</dd>
          </div>
          <div className="px-6 py-4 max-sm:px-4">
            <dt className="text-[13px] text-muted">Üyelik</dt>
            <dd className="mt-0.5 text-sm tabular-nums text-ink">
              {new Date(me.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}
            </dd>
          </div>
          <div className="px-6 py-4 max-sm:px-4">
            <dt className="text-[13px] text-muted">Başvurularım</dt>
            <dd className="mt-0.5 text-sm tabular-nums">
              <Link href="/me/applications" className="text-accent hover:underline">
                {me._count?.applications ?? 0} başvuru
              </Link>
            </dd>
          </div>
          <div className="px-6 py-4 max-sm:px-4">
            <dt className="text-[13px] text-muted">İlanlarım</dt>
            <dd className="mt-0.5 text-sm tabular-nums">
              {me.role === "STUDENT" ? (
                <span className="text-muted">Öğrenciler ilan açamaz</span>
              ) : (
                <Link href="/me/jobs" className="text-accent hover:underline">
                  {me._count?.jobPostings ?? 0} ilan
                </Link>
              )}
            </dd>
          </div>
        </dl>
      </section>

      {editing ? (
        <section className="card card-pad max-w-[720px]" aria-labelledby="edit-title">
          <h2 id="edit-title" className="section-title">
            Profili düzenle
          </h2>
          <form onSubmit={save} className="mt-4 grid gap-4 sm:grid-cols-2">
            {(
              [
                ["firstName", "Ad"],
                ["lastName", "Soyad"],
                ["headline", "Başlık (ör. Backend Developer)"],
                ["company", "Şirket / kurum"],
                ["location", "Şehir"],
                ["linkedinUrl", "LinkedIn bağlantısı"],
              ] as [Field, string][]
            ).map(([k, label]) => (
              <div key={k}>
                <label htmlFor={k} className="label">
                  {label}
                </label>
                <input
                  id={k}
                  className="input"
                  value={form[k]}
                  onChange={set(k)}
                  aria-invalid={Boolean(fieldErrors[k])}
                  aria-describedby={fieldErrors[k] ? `${k}-error` : undefined}
                />
                {err(k)}
              </div>
            ))}
            <div className="sm:col-span-2">
              <label htmlFor="bio" className="label">
                Hakkımda
              </label>
              <textarea id="bio" rows={4} className="input" value={form.bio} onChange={set("bio")} />
              {err("bio")}
            </div>
            {me.role !== "STUDENT" && (
              <div className="sm:col-span-2">
                <label className="flex items-center gap-2.5 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={isMentor}
                    onChange={(e) => setIsMentor(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  Öğrencilere mentorluk veriyorum
                </label>
                {isMentor && (
                  <div className="mt-3">
                    <label htmlFor="mentorshipTopics" className="label">
                      Mentorluk konuları
                    </label>
                    <input
                      id="mentorshipTopics"
                      className="input"
                      value={form.mentorshipTopics}
                      onChange={set("mentorshipTopics")}
                      placeholder="Kariyer planlama, mülakat hazırlığı"
                    />
                  </div>
                )}
              </div>
            )}
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? "Kaydediliyor…" : "Kaydet"}
              </button>
              <button type="button" className="btn-secondary" onClick={() => setEditing(false)}>
                Vazgeç
              </button>
            </div>
          </form>
        </section>
      ) : (
        <div className="grid gap-gap lg:grid-cols-[1fr_340px]">
          <section className="card card-pad" aria-labelledby="about-title">
            <h2 id="about-title" className="section-title">
              Hakkımda
            </h2>
            <p className="mt-3 whitespace-pre-line text-[15px] text-ink">
              {me.profile?.bio || "Henüz bir şey yazmadın. Profili düzenle ile kendini anlatabilirsin."}
            </p>
          </section>
          <section className="card card-pad" aria-labelledby="next-title">
            <h2 id="next-title" className="section-title">
              Sıradaki adım
            </h2>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              <li>
                <Link href="/jobs" className="text-accent hover:underline">
                  Açık ilanlara göz at
                </Link>
              </li>
              <li>
                <Link href="/mentorship" className="text-accent hover:underline">
                  Bir mentor bul
                </Link>
              </li>
              {me.role !== "STUDENT" && (
                <li>
                  <Link href="/me/jobs" className="text-accent hover:underline">
                    Ekibin için ilan yayınla
                  </Link>
                </li>
              )}
              {me.role === "ADMIN" && (
                <li>
                  <Link href="/admin" className="text-accent hover:underline">
                    Yönetim paneline git
                  </Link>
                </li>
              )}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <RequireAuth>
      <MePage />
    </RequireAuth>
  );
}
