"use client";

/**
 * Yönetim paneli -> Kullanıcılar: ara, rol ver/al, doğrula, sil.
 *   GET    /api/admin/users?search=&role=
 *   PATCH  /api/admin/users/:id/role     { role }
 *   PATCH  /api/admin/users/:id/verify   { isVerified }
 *   PATCH  /api/admin/users/:id/approve-email
 *   DELETE /api/admin/users/:id
 * Sunucu son yöneticinin rolünün düşürülmesini ve yöneticinin kendini silmesini 409 ile engeller.
 */
import { useCallback, useEffect, useState } from "react";
import Avatar from "./Avatar";
import { api } from "@/lib/api";
import { ROLE_LABEL, Role, useAuth } from "@/lib/auth";

interface AdminUserRow {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  isVerified: boolean;
  emailVerifiedAt: string | null;
  department: string | null;
  graduationYear: number | null;
  createdAt: string;
  avatarUrl?: string | null;
  _count: { jobPostings: number; applications: number };
}

const ROLES = Object.keys(ROLE_LABEL) as Role[];

export default function AdminUsers({ onChange }: { onChange?: () => void }) {
  const { user: me, refresh } = useAuth();
  const [rows, setRows] = useState<AdminUserRow[] | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"" | Role>("");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (roleFilter) params.set("role", roleFilter);
    try {
      const res = await api.get(`/admin/users?${params}`);
      setRows(res.data.data);
    } catch (err: any) {
      setMessage({ type: "error", text: err.response?.data?.message || "Kullanıcılar yüklenemedi." });
      setRows([]);
    }
  }, [search, roleFilter]);

  useEffect(() => {
    load();
    // Rol filtresi değişince hemen; arama formla gönderilince
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleFilter]);

  const act = async (id: string, fn: () => Promise<any>, ok: string) => {
    setBusy(id);
    setMessage(null);
    try {
      const res = await fn();
      setMessage({ type: "success", text: res?.data?.message || ok });
      await load();
      onChange?.();
      if (id === me?.id) await refresh();
    } catch (err: any) {
      const d = err.response?.data;
      setMessage({ type: "error", text: d?.error && typeof d.error === "string" && d.error !== "validation failed" ? d.error : d?.message || "İşlem yapılamadı." });
    } finally {
      setBusy(null);
    }
  };

  return (
    <section aria-labelledby="users-title">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <h2 id="users-title" className="section-title">
          Kullanıcılar ve roller
        </h2>
        <span className="text-sm tabular-nums text-muted">{rows ? `${rows.length} kullanıcı` : ""}</span>
      </div>

      <form
        className="mb-3 flex flex-wrap items-center gap-2"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
      >
        <label htmlFor="user-search" className="sr-only">
          Kullanıcı ara
        </label>
        <input
          id="user-search"
          type="search"
          className="input w-[300px] max-sm:w-full"
          placeholder="Ad, e-posta veya bölüm"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="submit" className="btn-secondary">
          Ara
        </button>
        <label htmlFor="role-filter" className="sr-only">
          Role göre süz
        </label>
        <select
          id="role-filter"
          className="input w-auto"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as "" | Role)}
        >
          <option value="">Tüm roller</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </select>
      </form>

      {message && (
        <div role={message.type === "error" ? "alert" : "status"} className={`alert alert-${message.type} mb-3`}>
          {message.text}
        </div>
      )}

      <div className="card overflow-hidden">
        {rows === null ? (
          <p className="card-pad text-sm text-muted">Yükleniyor…</p>
        ) : rows.length === 0 ? (
          <p className="card-pad text-sm text-muted">Bu aramaya uyan kullanıcı yok.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Kullanıcı</th>
                  <th>Rol</th>
                  <th>Durum</th>
                  <th className="num">İlan / başvuru</th>
                  <th className="text-right">
                    <span className="sr-only">İşlemler</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => {
                  const name = u.name || u.email;
                  const isMe = u.id === me?.id;
                  return (
                    <tr key={u.id}>
                      <td className="h-16">
                        <div className="flex items-center gap-3">
                          <Avatar name={name} size={32} src={u.avatarUrl} />
                          <div className="min-w-0">
                            <span className="font-semibold text-ink">
                              {name}
                              {isMe && <span className="ml-2 text-[13px] font-normal text-muted">(sen)</span>}
                            </span>
                            <span className="block truncate text-[13px] text-muted">
                              {u.email}
                              {u.department ? ` · ${u.department}` : ""}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <label htmlFor={`role-${u.id}`} className="sr-only">
                          {name} rolü
                        </label>
                        <select
                          id={`role-${u.id}`}
                          className="input h-8 w-[140px] text-[13px]"
                          value={u.role}
                          disabled={busy === u.id}
                          onChange={(e) => {
                            const role = e.target.value as Role;
                            if (isMe && role !== "ADMIN" && !confirm("Kendi yönetici rolünü kaldırıyorsun. Panele erişimin kapanacak. Devam?")) return;
                            act(u.id, () => api.patch(`/admin/users/${u.id}/role`, { role }), "Rol güncellendi.");
                          }}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABEL[r]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        {!u.emailVerifiedAt ? (
                          <span className="pill-warning">E-posta onaysız</span>
                        ) : u.isVerified ? (
                          <span className="pill-positive">Doğrulanmış</span>
                        ) : (
                          <span className="pill-warning">Bekliyor</span>
                        )}
                      </td>
                      <td className="num">
                        {u._count.jobPostings} / {u._count.applications}
                      </td>
                      <td className="text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            disabled={busy === u.id}
                            onClick={() =>
                              u.emailVerifiedAt
                                ? act(u.id, () => api.patch(`/admin/users/${u.id}/verify`, { isVerified: !u.isVerified }), "Güncellendi.")
                                : act(u.id, () => api.patch(`/admin/users/${u.id}/approve-email`), "E-posta onaylandı.")
                            }
                          >
                            {!u.emailVerifiedAt ? "E-postayı onayla" : u.isVerified ? "Doğrulamayı kaldır" : "Doğrula"}
                          </button>
                          <button
                            type="button"
                            className="btn-danger btn-sm"
                            disabled={busy === u.id || isMe}
                            title={isMe ? "Kendi hesabını buradan silemezsin" : undefined}
                            onClick={() => {
                              if (!confirm(`${name} ve tüm ilan/başvuruları silinsin mi? Bu işlem geri alınamaz.`)) return;
                              act(u.id, () => api.delete(`/admin/users/${u.id}`), "Kullanıcı silindi.");
                            }}
                          >
                            Sil
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
