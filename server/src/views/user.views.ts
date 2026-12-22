/**
 * ============================================================================
 * User HTML Views (MVC View Katmanı)
 * ============================================================================
 * Kullanıcı yönetimi için sunucu taraflı oluşturulan HTML sayfaları:
 * - Liste görünümü (GET /users)            -> DESIGN.md §7 "liste ekranı"
 * - Detay görünümü (GET /users/:id)        -> nesne başlığı + ilan tablosu
 * - Yeni kayıt formu (GET /users/new & POST /users)
 * - Düzenleme formu (GET /users/:id/edit & POST /users/:id/edit)
 * ============================================================================
 */

import { IUser } from "../models/User.model";
import { avatar, esc, renderLayout } from "./layout";

/** Detay sayfasında listelenen ilan satırı */
export interface UserJobPosting {
  id: number;
  title: string;
  company: string;
  location: string | null;
  type: string;
  _count?: { applications: number };
}

const ROLE_LABEL: Record<string, string> = {
  Alumni: "Mezun",
  Student: "Öğrenci",
  Faculty: "Akademisyen",
  Admin: "Yönetici",
};

const ROLE_PILL: Record<string, string> = {
  Alumni: "pill-accent",
  Student: "pill-neutral",
  Faculty: "pill-warning",
  Admin: "pill-negative",
};

const JOB_TYPE_LABEL: Record<string, string> = {
  FULL_TIME: "Tam zamanlı",
  PART_TIME: "Yarı zamanlı",
  INTERNSHIP: "Staj",
  REMOTE: "Uzaktan",
  CONTRACT: "Sözleşmeli",
};

function rolePill(role: string): string {
  return `<span class="pill ${ROLE_PILL[role] ?? "pill-neutral"}">${esc(ROLE_LABEL[role] ?? role)}</span>`;
}

function orDash(value: unknown): string {
  return value ? esc(value) : `<span class="dash">—</span>`;
}

/** Yeni kayıt ve düzenleme formunun ortak alanları */
function userFields(data: Partial<IUser> & Record<string, any>): string {
  const role = data.role || "Alumni";
  return `
    <div class="form-group">
      <label class="form-label" for="name">Ad soyad</label>
      <input type="text" id="name" name="name" class="form-control" required placeholder="Ahmet Yılmaz" value="${esc(data.name)}">
    </div>

    <div class="form-group">
      <label class="form-label" for="email">E-posta</label>
      <input type="email" id="email" name="email" class="form-control" required placeholder="ahmet@ogr.iu.edu.tr" value="${esc(data.email)}">
    </div>

    <div class="form-row">
      <div class="form-group">
        <label class="form-label" for="role">Rol</label>
        <select id="role" name="role" class="form-control">
          ${Object.entries(ROLE_LABEL)
            .map(([value, label]) => `<option value="${value}"${role === value ? " selected" : ""}>${label}</option>`)
            .join("")}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label" for="graduationYear">Mezuniyet yılı</label>
        <input type="number" id="graduationYear" name="graduationYear" class="form-control" required placeholder="2024" min="1950" max="2035" value="${esc(data.graduationYear)}">
      </div>
    </div>

    <div class="form-group">
      <label class="form-label" for="department">Bölüm</label>
      <input type="text" id="department" name="department" class="form-control" required placeholder="Bilgisayar Mühendisliği" value="${esc(data.department)}">
    </div>

    <div class="form-group">
      <label class="form-label" for="company">Şirket ve pozisyon</label>
      <input type="text" id="company" name="company" class="form-control" placeholder="Trendyol — Backend Developer" aria-describedby="company-hint" value="${esc(data.company)}">
      <p class="form-hint" id="company-hint">Boş bırakılabilir.</p>
    </div>`;
}

export class UserViews {
  /**
   * 1. Kullanıcı Listesi Sayfası (Read - All)
   */
  public static renderList(users: IUser[], search?: string, alertMessage?: string): string {
    const rows = users
      .map(
        (u) => `
          <tr>
            <td>
              <a href="/users/${u.id}" class="person" style="text-decoration:none">
                ${avatar(u.name)}
                <span><b>${esc(u.name)}</b><small>${esc(u.email)}</small></span>
              </a>
            </td>
            <td>${rolePill(u.role)}</td>
            <td class="hide-sm">${esc(u.department)}</td>
            <td class="num">${esc(u.graduationYear)}</td>
            <td class="hide-sm">${orDash(u.company)}</td>
            <td class="end">
              <div class="actions" style="justify-content:flex-end">
                <a href="/users/${u.id}/edit" class="btn btn-secondary btn-sm">Düzenle</a>
                <form action="/users/${u.id}/delete" method="POST" onsubmit="return confirm('Bu kullanıcı ve ilanları silinsin mi? Bu işlem geri alınamaz.');">
                  <button type="submit" class="btn btn-danger btn-sm">Sil</button>
                </form>
              </div>
            </td>
          </tr>`
      )
      .join("");

    const body =
      users.length > 0
        ? `<div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Kullanıcı</th>
                  <th>Rol</th>
                  <th class="hide-sm">Bölüm</th>
                  <th class="num">Mezuniyet</th>
                  <th class="hide-sm">Şirket</th>
                  <th class="end"><span class="dash">İşlemler</span></th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>`
        : `<div class="empty">
            <p>${search ? `“${esc(search)}” için kullanıcı bulunamadı.` : "Henüz kullanıcı yok."}</p>
            <p>${search ? `<a href="/users" class="btn btn-secondary btn-sm">Aramayı temizle</a>` : `<a href="/users/new" class="btn btn-primary btn-sm">İlk kullanıcıyı ekle</a>`}</p>
          </div>`;

    const content = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Kullanıcı yönetimi</h1>
          <p class="page-sub">Sistemdeki mezun, öğrenci, akademisyen ve yöneticiler.</p>
        </div>
        <a href="/users/new" class="btn btn-primary">Yeni kullanıcı</a>
      </div>

      <section class="card kpi-strip" aria-label="Rollere göre kullanıcılar" style="margin-bottom:var(--gap)">
        ${(["Alumni", "Student", "Faculty", "Admin"] as const)
          .map((role) => {
            const n = users.filter((u) => u.role === role).length;
            const share = users.length ? Math.round((n / users.length) * 100) : 0;
            return `<div class="kpi"><p class="kpi-label">${ROLE_LABEL[role]}</p><p class="kpi-value">${n}</p><p class="kpi-note">listedekilerin %${share}'i</p></div>`;
          })
          .join("")}
      </section>

      <form method="GET" action="/users" class="toolbar" role="search">
        <label for="search" class="form-label" style="position:absolute;left:-9999px">Kullanıcı ara</label>
        <input type="search" id="search" name="search" class="form-control" placeholder="İsim, e-posta veya bölüm" value="${esc(search)}">
        <button type="submit" class="btn btn-secondary">Ara</button>
        ${search ? `<a href="/users" class="btn btn-secondary">Temizle</a>` : ""}
        <span class="count"><b>${users.length}</b> kullanıcı</span>
      </form>

      <section class="card" aria-label="Kullanıcı listesi">${body}</section>
    `;

    return renderLayout(content, {
      title: "Kullanıcılar",
      activeNav: "users",
      alert: alertMessage ? { type: "success", message: alertMessage } : undefined,
    });
  }

  /**
   * 2. Tekil Kullanıcı Detay Sayfası (Read - One)
   */
  public static renderDetail(user: IUser, jobs: UserJobPosting[] = []): string {
    const totalApplications = jobs.reduce((sum, j) => sum + (j._count?.applications ?? 0), 0);

    const jobRows = jobs
      .map(
        (job) => `
          <tr>
            <td><b style="font-weight:600">${esc(job.title)}</b><div class="meta">${esc(job.company)} · ${job.location ? esc(job.location) : "Konum belirtilmedi"}</div></td>
            <td><span class="pill pill-accent">${esc(JOB_TYPE_LABEL[job.type] ?? job.type)}</span></td>
            <td class="num">${job._count?.applications ?? 0}</td>
            <td class="end"><a href="/api/jobs/${job.id}/applications" class="btn btn-secondary btn-sm">Başvuranlar</a></td>
          </tr>`
      )
      .join("");

    const content = `
      <a href="/users" class="back">← Kullanıcılar</a>

      <div class="stack">
        <section class="card" aria-label="Kullanıcı bilgileri">
          <div class="object-head">
            ${avatar(user.name, true)}
            <div class="who">
              <h1>${esc(user.name)}</h1>
              <p class="meta">${esc(user.department)} · ${esc(user.graduationYear)} mezunu${user.company ? ` · ${esc(user.company)}` : ""}</p>
            </div>
            <div class="actions">
              <a href="/users/${user.id}/edit" class="btn btn-secondary">Düzenle</a>
              <form action="/users/${user.id}/delete" method="POST" onsubmit="return confirm('Bu kullanıcı ve ilanları silinsin mi? Bu işlem geri alınamaz.');">
                <button type="submit" class="btn btn-danger">Sil</button>
              </form>
            </div>
          </div>
          <dl class="facts">
            <div><dt>Rol</dt><dd>${rolePill(user.role)}</dd></div>
            <div><dt>E-posta</dt><dd><a href="mailto:${esc(user.email)}">${esc(user.email)}</a></dd></div>
            <div><dt>Kayıt tarihi</dt><dd class="tnum">${new Date(user.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}</dd></div>
            <div><dt>İlan / başvuru</dt><dd class="tnum">${jobs.length} ilan · ${totalApplications} başvuru</dd></div>
          </dl>
        </section>

        <section class="card" id="jobs" aria-labelledby="jobs-title">
          <div class="card-head">
            <h2 class="section-title" id="jobs-title">Yayınladığı ilanlar</h2>
            <a href="/api/users/${user.id}/jobs" class="btn btn-secondary btn-sm">JSON</a>
          </div>
          ${
            jobs.length === 0
              ? `<div class="empty"><p>Bu kullanıcı henüz ilan yayınlamadı.</p><p class="meta">İlanlar <code>POST /api/users/${user.id}/jobs</code> ile eklenir.</p></div>`
              : `<div class="table-wrap" style="margin-top:8px">
                  <table class="table">
                    <thead><tr><th>İlan</th><th>Tür</th><th class="num">Başvuru</th><th class="end"><span class="dash">İşlem</span></th></tr></thead>
                    <tbody>${jobRows}</tbody>
                  </table>
                </div>`
          }
        </section>
      </div>
    `;

    return renderLayout(content, {
      title: user.name,
      activeNav: "users",
    });
  }

  /**
   * 3. Yeni Kullanıcı Oluşturma Formu (Create - Form)
   */
  public static renderCreateForm(formData: any = {}, errorMessage?: string): string {
    const content = `
      <a href="/users" class="back">← Kullanıcılar</a>
      <div class="page-head">
        <div>
          <h1 class="page-title">Yeni kullanıcı</h1>
          <p class="page-sub">Ağa yeni bir mezun, öğrenci ya da akademisyen ekle.</p>
        </div>
      </div>

      <section class="card form-card" aria-label="Kullanıcı formu">
        <form action="/users" method="POST" class="card-body">
          ${userFields(formData)}
          <div class="form-foot">
            <button type="submit" class="btn btn-primary">Kullanıcıyı oluştur</button>
            <a href="/users" class="btn btn-secondary">Vazgeç</a>
          </div>
        </form>
      </section>
    `;

    return renderLayout(content, {
      title: "Yeni kullanıcı",
      activeNav: "users",
      alert: errorMessage ? { type: "error", message: errorMessage } : undefined,
    });
  }

  /**
   * 4. Kullanıcı Güncelleme Formu (Update - Form)
   */
  public static renderEditForm(user: IUser, errorMessage?: string): string {
    const content = `
      <a href="/users/${user.id}" class="back">← ${esc(user.name)}</a>
      <div class="page-head">
        <div>
          <h1 class="page-title">Kullanıcıyı düzenle</h1>
          <p class="page-sub">${esc(user.name)} · ${esc(user.email)}</p>
        </div>
      </div>

      <section class="card form-card" aria-label="Kullanıcı formu">
        <form action="/users/${user.id}/edit" method="POST" class="card-body">
          ${userFields(user as any)}
          <div class="form-foot">
            <button type="submit" class="btn btn-primary">Değişiklikleri kaydet</button>
            <a href="/users/${user.id}" class="btn btn-secondary">Vazgeç</a>
          </div>
        </form>
      </section>
    `;

    return renderLayout(content, {
      title: `Düzenle: ${user.name}`,
      activeNav: "users",
      alert: errorMessage ? { type: "error", message: errorMessage } : undefined,
    });
  }
}
