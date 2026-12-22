"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Mark from "@/components/Mark";
import AuthAside from "@/components/AuthAside";
import { api } from "@/lib/api";
import ResendVerification from "@/components/ResendVerification";

type FieldErrors = Record<string, string>;

const DEPARTMENTS = [
  { value: "Bilgisayar Mühendisliği", label: "Bilgisayar Mühendisliği" },
  { value: "Elektrik-Elektronik Mühendisliği", label: "Elektrik-Elektronik Müh." },
  { value: "İktisat", label: "İktisat" },
  { value: "İşletme", label: "İşletme" },
  { value: "Hukuk", label: "Hukuk" },
  { value: "Matematik", label: "Matematik" },
  { value: "Tıp", label: "Tıp" },
];

const ROLES = [
  { value: "ALUMNI" as const, label: "Mezunum" },
  { value: "STUDENT" as const, label: "Öğrenciyim" },
];

/** Alanın altındaki açıklama ve hata id'lerini aria-describedby için birleştirir. */
function describedBy(...ids: (string | false | undefined)[]) {
  const list = ids.filter(Boolean).join(" ");
  return list || undefined;
}

export default function RegisterPage() {
  const [role, setRole] = useState<"ALUMNI" | "STUDENT">("ALUMNI");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [department, setDepartment] = useState("Bilgisayar Mühendisliği");
  const [graduationYear, setGraduationYear] = useState("2022");
  const [headline, setHeadline] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);

  // Karşılama sayfasında seçilen yıl: /register?yil=2005
  useEffect(() => {
    const year = new URLSearchParams(window.location.search).get("yil");
    if (year && /^\d{4}$/.test(year)) setGraduationYear(year);
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setLoading(true);

    try {
      const res = await api.post("/auth/register", {
        email,
        password,
        role,
        firstName,
        lastName,
        headline: headline || `${department} ${role === "ALUMNI" ? "mezunu" : "öğrencisi"}`,
        department,
        graduationYear: Number(graduationYear),
        company,
        location,
        acceptTerms,
      });

      setNotice(res.data.message);
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.fields && typeof data.fields === "object") setFieldErrors(data.fields);
      setError(
        data?.fields
          ? "Bazı alanlar eksik ya da hatalı. Alanların altındaki notlara bak."
          : data?.message || data?.error || "Sunucuya ulaşılamadı. Biraz sonra tekrar dene."
      );
    } finally {
      setLoading(false);
    }
  };

  const fe = (name: string) =>
    fieldErrors[name] ? (
      <p id={`${name}-error`} className="field-error">
        {fieldErrors[name]}
      </p>
    ) : null;
  const errId = (name: string) => (fieldErrors[name] ? `${name}-error` : undefined);

  return (
    <div className="mt-8 grid w-full gap-gap lg:grid-cols-[420px_1fr]">
      <div className="mx-auto w-full max-w-[420px]">
      <div className="mb-6 flex items-center justify-center gap-2.5 lg:hidden">
        <Mark size={28} />
        <span className="text-[17px] font-semibold text-ink">AlumniTrack</span>
      </div>

      <div className="card card-pad">
        <h1 className="text-[26px] font-bold leading-tight text-ink">Hesap oluştur</h1>
        <p className="mt-1 text-sm text-muted">Mezun oldun, ağdan çıkmadın.</p>

        {error && (
          <div role="alert" className="alert alert-error mt-5">
            {error}
          </div>
        )}
        {notice && (
          <div className="mt-5">
            <div role="status" className="alert alert-success">
              {notice}
            </div>
            <p className="mt-4 text-sm text-ink">
              Bağlantı <strong>{email}</strong> adresine gönderildi ve 24 saat geçerli.
            </p>
            <ResendVerification email={email} />
          </div>
        )}

        {!notice && <form onSubmit={handleRegister} className="mt-5 space-y-4">
          <fieldset>
            <legend className="label">Hesap türü</legend>
            <div className="grid grid-cols-2 gap-1 rounded-control border border-control bg-surface p-1">
              {ROLES.map((r) => {
                const active = role === r.value;
                return (
                  <label
                    key={r.value}
                    className={`flex h-7 cursor-pointer items-center justify-center rounded-[4px] text-sm transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
                      active ? "bg-accent-soft font-medium text-accent-ink" : "text-muted hover:text-ink"
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={r.value}
                      checked={active}
                      onChange={() => setRole(r.value)}
                      className="sr-only"
                    />
                    {r.label}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="firstName" className="label">
                Ad
              </label>
              <input
                id="firstName"
                type="text"
                required
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Ahmet"
                className="input"
                aria-invalid={Boolean(fieldErrors.firstName)}
                aria-describedby={errId("firstName")}
              />
              {fe("firstName")}
            </div>
            <div>
              <label htmlFor="lastName" className="label">
                Soyad
              </label>
              <input
                id="lastName"
                type="text"
                required
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Yılmaz"
                className="input"
                aria-invalid={Boolean(fieldErrors.lastName)}
                aria-describedby={errId("lastName")}
              />
              {fe("lastName")}
            </div>
          </div>

          <div>
            <label htmlFor="email" className="label">
              E-posta
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ahmet.yilmaz@ogr.iu.edu.tr"
              className="input"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={errId("email")}
            />
            {fe("email")}
          </div>

          <div>
            <label htmlFor="password" className="label">
              Şifre
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={describedBy("password-hint", errId("password"))}
            />
            <p id="password-hint" className="hint">
              En az 8 karakter; en az bir harf ve bir rakam.
            </p>
            {fe("password")}
          </div>

          <div className="grid grid-cols-[1fr_120px] gap-3">
            <div className="min-w-0">
              <label htmlFor="department" className="label">
                Bölüm
              </label>
              <select
                id="department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="input pr-8"
                aria-invalid={Boolean(fieldErrors.department)}
                aria-describedby={errId("department")}
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
              {fe("department")}
            </div>
            <div>
              <label htmlFor="graduationYear" className="label">
                {role === "ALUMNI" ? "Mezuniyet yılı" : "Hedef mezuniyet"}
              </label>
              <input
                id="graduationYear"
                type="number"
                required
                min={1970}
                max={2035}
                inputMode="numeric"
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                className="input tabular-nums"
                aria-invalid={Boolean(fieldErrors.graduationYear)}
                aria-describedby={errId("graduationYear")}
              />
              {fe("graduationYear")}
            </div>
          </div>

          <div>
            <label htmlFor="headline" className="label">
              Unvan veya pozisyon <span className="font-normal text-muted">(isteğe bağlı)</span>
            </label>
            <input
              id="headline"
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Frontend Developer, Trendyol"
              className="input"
              aria-invalid={Boolean(fieldErrors.headline)}
              aria-describedby={describedBy("headline-hint", errId("headline"))}
            />
            <p id="headline-hint" className="hint">
              Boş bırakırsan bölümün ve durumun yazılır.
            </p>
            {fe("headline")}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="company" className="label">
                Şirket / kurum <span className="font-normal text-muted">(isteğe bağlı)</span>
              </label>
              <input
                id="company"
                type="text"
                autoComplete="organization"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Trendyol"
                className="input"
                aria-invalid={Boolean(fieldErrors.company)}
                aria-describedby={errId("company")}
              />
              {fe("company")}
            </div>
            <div>
              <label htmlFor="location" className="label">
                Şehir <span className="font-normal text-muted">(isteğe bağlı)</span>
              </label>
              <input
                id="location"
                type="text"
                autoComplete="address-level2"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="İstanbul"
                className="input"
                aria-invalid={Boolean(fieldErrors.location)}
                aria-describedby={errId("location")}
              />
              {fe("location")}
            </div>
          </div>

          {role === "ALUMNI" && (
            <p className="alert alert-info">
              Mezun hesapları bir yöneticinin doğrulamasından sonra mezun dizininde görünür.
            </p>
          )}

          <div>
            <label className="flex items-start gap-2.5 text-sm text-ink">
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
                aria-invalid={Boolean(fieldErrors.acceptTerms)}
                aria-describedby={errId("acceptTerms")}
                required
              />
              <span>
                Bilgilerimin İstanbul Üniversitesi mezun ağında görünmesini ve kullanım koşullarını kabul ediyorum.
              </span>
            </label>
            {fe("acceptTerms")}
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Hesap oluşturuluyor…" : "Hesap oluştur"}
          </button>
        </form>}
      </div>

      <p className="mt-5 text-center text-sm text-muted">
        Zaten hesabın var mı?{" "}
        <Link href="/login" className="font-medium text-accent hover:underline">
          Giriş yap
        </Link>
      </p>
      </div>
      <AuthAside />
    </div>
  );
}
