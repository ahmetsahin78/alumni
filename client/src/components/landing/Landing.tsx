"use client";

/**
 * Karşılama sayfası: giriş yapmamış ziyaretçinin gördüğü "/" (DESIGN.md §7).
 *
 * Fikir: Beyazıt kapısı yerinde durur, yıllar önünden geçer. Dört arşiv fotoğrafında kapının
 * kemeri aynı noktaya sabitlenir (Landing.module.css, .photo); kaydırdıkça yıl değişir.
 * Sayfadaki tek şekil kemerdir: pencere, düğme, fotoğraf çerçevesi ve "her kemer bir mezun".
 * Sayılar GET /api/home'dan gelir; veri gelmezse sayfa sayısız çalışır.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Avatar from "@/components/Avatar";
import Mark from "@/components/Mark";
import ThemeToggle from "@/components/ThemeToggle";
import { api } from "@/lib/api";
import type { HomeData } from "@/lib/home";
import s from "./Landing.module.css";

const ERAS = [
  { src: "/landing/kapi-1890.webp", w: 1860, h: 1350, year: "1890'lar", note: "Meydanda hindi sürüsü, bir köşede öküz arabası.", alt: "Beyazıt kapısı ve kulesi, 1890'lardan renklendirilmiş baskı" },
  { src: "/landing/kapi-1901.webp", w: 1842, h: 1432, year: "1901", note: "Atlı arabalar kapının önünde yolcu bekliyor.", alt: "Atlı arabalar ve Beyazıt kapısı, 1901" },
  { src: "/landing/kapi-1953.webp", w: 1920, h: 1268, year: "1953", note: "Kapının üstünde artık İstanbul Üniversitesi yazıyor.", alt: "Beyazıt kapısı ve bahçesi, 1953, siyah beyaz" },
  { src: "/landing/kapi-2025.webp", w: 1920, h: 1536, year: "2025", note: "Bu kapıdan geçenler şimdi burada buluşuyor.", alt: "Beyazıt kapısı, 2025" },
];

/** Yıl seçicisinin yanında, seçilen yıla en yakın fotoğraf gösterilir. */
const GATES = [
  { year: 1953, src: "/landing/kapi-1953.webp", pos: "10% 50%" },
  { year: 2007, src: "/landing/kapi-2007.webp", pos: "50% 60%" },
  { year: 2013, src: "/landing/kapi-2013.webp", pos: "50% 50%" },
  { year: 2025, src: "/landing/kapi-2025.webp", pos: "51% 100%" },
];

const STEPS = [
  { name: "Kaydol", text: "Adın, e-postan, bölümün ve mezuniyet yılın.", src: "/landing/merdiven.webp", alt: "Beyazıt yerleşkesinde merdivenler ve sütunlu geçit" },
  { name: "Doğrula", text: "E-postana gelen bağlantıya bir kez tıkla.", src: "/landing/genclik-aniti.webp", alt: "Beyazıt yerleşkesindeki Atatürk ve Gençlik Anıtı" },
  { name: "Buluş", text: "Dizinde görün, mentorluk iste, ilana başvur.", src: "/landing/kule.webp", alt: "Beyazıt Kulesi, eski bir fotoğraf" },
];

const CREDITS = [
  ["Kapı, 1890'lar", "Photochrom Print Collection", "kamu malı", "https://commons.wikimedia.org/wiki/File:Seraskierat_(i.e.,_Seraskerat)_(War_Ministry),_Constantinople,_Turkey-LCCN2001699435.jpg"],
  ["Kapı, 1901", "Hallwylska museet", "kamu malı", "https://commons.wikimedia.org/?curid=44812169"],
  ["Kapı, 1953", "Zdravko Pečar", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Istanbul_University_Gate.tif"],
  ["Kapı, 2007", "Danbury, Dsmurat", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Istanbul_University_cropped.JPG"],
  ["Kapı, 2010", "AwOiSoAk KaOsIoWa", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Istanbul_University_-_Main_gate.jpg"],
  ["Kapı, 2013", "G.OZCAN", "CC BY-SA 2.0", "https://commons.wikimedia.org/wiki/File:Istanbul_University_-_2013.jpg"],
  ["Kapı, 2025", "Medelam", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Istanbul_University_Entrance_Gate,_2025.jpg"],
  ["Merdivenler", "Kadı", "CC BY 4.0", "https://commons.wikimedia.org/wiki/File:Istanbul_University_(04122024)_02.jpg"],
  ["Atatürk ve Gençlik Anıtı", "Zafer", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Istanbul_University_20220421_(1).jpg"],
  ["Beyazıt Kulesi", "SALT Araştırma", "bilinen kısıtlama yok", "https://commons.wikimedia.org/?curid=41517087"],
];

const THIS_YEAR = new Date().getFullYear();
/** shortcut: yıl başına en fazla 8 kemer çizilir (sayı yine tam yazar); mezun sayısı artınca ölçekle. */
const MAX_ARCHES = 8;

const TABS = ["Dönem arkadaşların", "Mentorluk", "İş ilanları", "Etkinlikler"] as const;

function Preview({ tab, data }: { tab: (typeof TABS)[number]; data: HomeData | null }) {
  if (!data) return <p className={s.empty}>Güncel liste yükleniyor.</p>;

  if (tab === "Dönem arkadaşların") {
    return (
      <>
        <ul>
          {data.newMembers.slice(0, 5).map((m) => (
            <li key={m.id} className={s.row}>
              <Avatar name={m.name ?? "Mezun"} size={40} />
              <span className="min-w-0 flex-1">
                <b className="block truncate">{m.name}</b>
                <span className="block truncate text-muted">{m.headline || m.department}</span>
              </span>
              <span className="tabular-nums">{m.graduationYear}</span>
            </li>
          ))}
        </ul>
        <Link href="/alumni" className={s.textLink}>Mezun dizinini aç</Link>
      </>
    );
  }
  if (tab === "Mentorluk") {
    return (
      <>
        <p className={s.bigFact}>{data.mentors}</p>
        <p className={s.factText}>mezun şu an mentorluk veriyor. Dizinden seç, isteğini gönder, kabul edince konuşmaya başlayın.</p>
        <Link href="/alumni" className={s.textLink}>Mentorları dizinde gör</Link>
      </>
    );
  }
  if (tab === "İş ilanları") {
    return (
      <>
        <ul>
          {data.latestJobs.slice(0, 5).map((j) => (
            <li key={j.id} className={s.row}>
              <span className="min-w-0 flex-1">
                <b className="block truncate">{j.title}</b>
                <span className="block truncate text-muted">{[j.company, j.location].filter(Boolean).join(", ")}</span>
              </span>
            </li>
          ))}
        </ul>
        <Link href="/jobs" className={s.textLink}>{data.openJobs} açık ilanın tamamı</Link>
      </>
    );
  }
  return (
    <>
      {data.events.length === 0 ? (
        <p className={s.empty}>Takvimde şu an yaklaşan etkinlik yok. Yeni buluşmalar burada duyurulur.</p>
      ) : (
        <ul>
          {data.events.map((e) => (
            <li key={e.id} className={s.row}>
              <span className="min-w-0 flex-1">
                <b className="block truncate">{e.title}</b>
                <span className="block truncate text-muted">{e.location}</span>
              </span>
              <span>{new Date(e.eventDate).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long" })}</span>
            </li>
          ))}
        </ul>
      )}
      <Link href="/events" className={s.textLink}>Etkinlik takvimini aç</Link>
    </>
  );
}

export default function Landing() {
  const root = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<HomeData | null>(null);
  const [year, setYear] = useState(2005);
  const [tab, setTab] = useState<(typeof TABS)[number]>(TABS[0]);

  useEffect(() => {
    delete document.documentElement.dataset.session; // layout.tsx: açılıştaki gizleme biter
    api.get("/home").then((res) => setData(res.data.data)).catch(() => {});
  }, []);

  // Veri gelince bölümlerin boyu değişebilir: tetikleyiciler yeniden ölçülür
  useEffect(() => {
    ScrollTrigger.refresh();
  }, [data, tab]);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const el = root.current!;
    const mm = gsap.matchMedia(el);

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(el);
      el.dataset.live = "";

      // 1. Kemer tüm ekrana açılır, sonra kapı yerinde dururken yıllar değişir
      const photos = q("[data-photo]");
      const labels = q("[data-era]");
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: q("[data-scene]"), start: "top top", end: "bottom bottom", scrub: true },
      });
      tl.to(q("[data-hero]"), { autoAlpha: 0, y: -60, duration: 0.4 }, 0)
        .to(q("[data-window]"), { "--p": 1, duration: 1, ease: "power1.inOut" }, 0)
        .fromTo(q("[data-door]"), { yPercent: 105 }, { yPercent: 0, duration: 0.35, ease: "power2.out" }, 0.75);
      photos.forEach((photo, i) => {
        const at = i === 0 ? 0 : 0.6 + i * 0.95;
        tl.fromTo(photo, { scale: 1 }, { scale: [1.18, 1.3, 1.12, 1.06][i], duration: i === 0 ? 1.8 : 1.2 }, at);
        if (i === 0) return;
        tl.fromTo(photo, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, at)
          .to(labels[i - 1], { autoAlpha: 0, y: -24, duration: 0.12 }, at)
          .fromTo(labels[i], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.13 }, at + 0.12);
      });

      // 2. Bölüm parçaları okuma sırasıyla gelir
      q("[data-group]").forEach((group) => {
        gsap.from(group.querySelectorAll("[data-in]"), {
          opacity: 0, y: 28, duration: 0.8, ease: "expo.out", stagger: 0.08,
          scrollTrigger: { trigger: group, start: "top 80%", once: true },
        });
      });
      gsap.from(q("[data-col]"), {
        scaleY: 0, transformOrigin: "bottom", duration: 0.7, ease: "expo.out", stagger: 0.012,
        scrollTrigger: { trigger: q("[data-arcade]"), start: "top 88%", once: true },
      });

      // 3. Kemer içindeki fotoğraflar kaydırmayla hafifçe kayar
      q("[data-drift]").forEach((img) => {
        gsap.fromTo(img, { yPercent: -5 }, {
          yPercent: 5, ease: "none",
          scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: true },
        });
      });

      return () => { delete el.dataset.live; };
    });
    return () => mm.revert();
  }, []);

  const first = Math.min(1970, data?.cohorts[0]?.year ?? 1970);
  const years = Array.from({ length: THIS_YEAR - first + 1 }, (_, i) => first + i);
  const count = (y: number) => data?.cohorts.find((c) => c.year === y)?.total ?? 0;
  const here = count(year);
  const gate = GATES.reduce((a, b) => (Math.abs(b.year - year) < Math.abs(a.year - year) ? b : a));

  return (
    <div ref={root} className={s.page}>
      <section data-scene className={s.scene} aria-label="Beyazıt kapısı">
        <div className={s.stage}>
          <div data-window className={s.window}>
            <div className={s.shift}>
              {ERAS.map((e, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={e.year} data-photo src={e.src} width={e.w} height={e.h} alt={e.alt} className={`${s.photo} ${s[`era${i}`]}`} />
              ))}
            </div>
          </div>

          <div data-hero className={s.hero}>
            <header className={s.bar}>
              <Link href="/" className={s.brand}>
                <Mark size={28} />
                AlumniTrack
              </Link>
              <nav aria-label="Ana menü" className={s.links}>
                <Link href="/alumni">Mezunlar</Link>
                <Link href="/jobs">İlanlar</Link>
                <Link href="/events">Etkinlikler</Link>
              </nav>
              <div className={s.account}>
                <ThemeToggle />
                <Link href="/login">Giriş yap</Link>
              </div>
            </header>
            <div className={s.heroText}>
              <h1>
                Beyazıt&apos;tan çıkan <br />
                her yol burada kesişir.
              </h1>
              <p>
                İstanbul Üniversitesi mezun ağı. Dönem arkadaşlarını bul, bir mezundan mentorluk iste, iş ilanlarına başvur.
              </p>
              <Link href="/register" className={s.doorButton}>Mezun ağına katıl</Link>
            </div>
          </div>

          <div data-door className={s.door}>
            <h2>Kapı yerinde, yıllar geçiyor</h2>
            <div className={s.eras}>
              {ERAS.map((e) => (
                <div key={e.year} data-era className={s.era}>
                  <p className={s.eraYear}>{e.year}</p>
                  <p>{e.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section data-group className={s.section} aria-labelledby="yil-baslik">
        <div className={s.yearGrid}>
          <figure data-in className={s.yearPhoto}>
            <div className={s.arch}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img key={gate.src} src={gate.src} alt="" loading="lazy" style={{ objectPosition: gate.pos }} className={s.swap} />
            </div>
            <figcaption>Beyazıt kapısı, {gate.year}</figcaption>
          </figure>
          <div className={s.yearText}>
            <h2 id="yil-baslik" data-in>Sen hangi yıl mezun oldun?</h2>
            <output data-in htmlFor="yil" className={s.yearNumber}>{year}</output>
            <p data-in aria-live="polite">
              {!data
                ? "Yılını seç, dönem arkadaşlarının yanına sen de geç."
                : here > 0
                  ? `${year} mezunlarından ${here} kişi ağda. Yanlarına sen de geç.`
                  : `${year} mezunlarından henüz kimse yok. Kapıdan ilk sen geç.`}
            </p>
            <div data-in>
              <Link href={`/register?yil=${year}`} className={s.doorButton}>{year} mezunu olarak katıl</Link>
            </div>
          </div>
        </div>

        <div data-arcade className={s.arcade} aria-hidden="true">
          {years.map((y) => (
            <div key={y} data-col className={s.col} onClick={() => setYear(y)}>
              {y === year && <i className={s.you} />}
              {Array.from({ length: Math.min(count(y), MAX_ARCHES) }, (_, i) => <i key={i} className={s.grad} />)}
              <i className={y === year ? s.baseOn : s.base} />
            </div>
          ))}
        </div>
        <input
          id="yil"
          type="range"
          min={first}
          max={THIS_YEAR}
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          aria-label="Mezuniyet yılın"
          className={s.range}
        />
        <div className={s.scale}>
          <span>{first}</span>
          <span>Her mavi kemer ağdaki bir mezun, koyu kemer sensin.</span>
          <span>{THIS_YEAR}</span>
        </div>
      </section>

      <section data-group className={`${s.section} ${s.tint}`} aria-labelledby="icerik-baslik">
        <h2 id="icerik-baslik" data-in>Kapının ardında ne var?</h2>
        <div className={s.index}>
          <div className={s.tabs}>
            {TABS.map((t) => (
              <button key={t} type="button" data-in aria-pressed={t === tab} onClick={() => setTab(t)}>{t}</button>
            ))}
          </div>
          <div data-in data-ui className={s.panel} aria-live="polite">
            <div key={tab} className={s.swap}>
              <Preview tab={tab} data={data} />
            </div>
          </div>
        </div>
      </section>

      <section data-group className={s.section} aria-labelledby="adim-baslik">
        <h2 id="adim-baslik" data-in>Üç adımda içeridesin</h2>
        <ol className={s.steps}>
          {STEPS.map((st) => (
            <li key={st.name} data-in>
              <div className={s.arch}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img data-drift src={st.src} alt={st.alt} width={900} height={1200} loading="lazy" />
              </div>
              <h3>{st.name}</h3>
              <p>{st.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section data-group className={s.close} aria-labelledby="son-baslik">
        <div className={s.closeArch}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img data-drift src="/landing/kapi-2010.webp" alt="Beyazıt kapısı, yakından" width={1700} height={1133} loading="lazy" />
        </div>
        <div className={s.closeText}>
          <h2 id="son-baslik" data-in>Kapı açık.</h2>
          <p data-in>
            {data ? `${data.totalAlumni} mezun içeride. ` : ""}Kayıt ücretsiz, öğrenciler de katılabilir.
          </p>
          <div data-in>
            <Link href="/register" className={s.doorButton}>Kayıt ol</Link>
          </div>
        </div>
      </section>

      <footer className={s.footer}>
        <p className={s.giant} aria-hidden="true">AlumniTrack</p>
        <div className={s.footRow}>
          <p>İstanbul Üniversitesi mezun ağı. Web Programlama dersi projesi.</p>
          <nav aria-label="Alt menü">
            <Link href="/alumni">Mezunlar</Link>
            <Link href="/jobs">İlanlar</Link>
            <Link href="/events">Etkinlikler</Link>
            <Link href="/login">Giriş yap</Link>
          </nav>
        </div>
        <details className={s.credits}>
          <summary>Fotoğraf kaynakları</summary>
          <ul>
            {CREDITS.map(([title, by, licence, href]) => (
              <li key={title}>
                <a href={href} target="_blank" rel="noreferrer">{title}</a>: {by}, {licence}, Wikimedia Commons
              </li>
            ))}
          </ul>
          <p>Fotoğraflar kırpıldı ve küçültüldü.</p>
        </details>
      </footer>
    </div>
  );
}
