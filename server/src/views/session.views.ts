import { AuthenticatedUser } from "../middlewares/auth";
import { esc, renderLayout } from "./layout";

export class SessionViews {
  static login(opts: { next: string; email?: string; error?: string; user?: AuthenticatedUser | null }): string {
    const { next, email, error, user } = opts;
    const content = user
      ? `
      <h1 class="page-title">Oturum açık</h1>
      <p class="page-sub">${esc(user.name || user.email)} olarak giriş yaptın.</p>
      <form action="/logout" method="POST"><button type="submit" class="btn btn-secondary">Çıkış yap</button></form>`
      : `
      <div class="page-head"><div>
        <h1 class="page-title">Giriş yap</h1>
        <p class="page-sub">Kayıtları değiştirmek için yetkili bir hesapla giriş yap.</p>
      </div></div>
      <form action="/login" method="POST" class="card card-body" style="max-width:420px">
        <input type="hidden" name="next" value="${esc(next)}">
        <div class="form-group"><label class="form-label" for="email">E-posta</label>
          <input class="form-control" id="email" name="email" type="email" required autocomplete="email" value="${esc(email)}"></div>
        <div class="form-group"><label class="form-label" for="password">Şifre</label>
          <input class="form-control" id="password" name="password" type="password" required autocomplete="current-password"></div>
        <button type="submit" class="btn btn-primary">Giriş yap</button>
      </form>`;
    return renderLayout(content, { title: "Giriş yap", alert: error ? { type: "error", message: error } : undefined });
  }

  static forbidden(): string {
    return renderLayout(
      `<h1 class="page-title">Bu işlem için yetkin yok</h1>
       <p class="page-sub">Yetkili bir hesaba geçmek için önce çıkış yap.</p>
       <form action="/logout" method="POST"><button type="submit" class="btn btn-secondary">Çıkış yap</button></form>`,
      { title: "Yetki yok" }
    );
  }
}
