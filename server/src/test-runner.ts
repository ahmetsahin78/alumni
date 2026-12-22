import http from "http";
import { AddressInfo } from "net";
import app from "./index";
import { alumniStore } from "./storage/inMemoryStore";
import { userModel } from "./models/User.model";
import { announcementModel } from "./models/Announcement.model";
import prisma from "./prisma";
import fs from "fs";
import os from "os";
import path from "path";
import { errorHandler } from "./middlewares/errorHandler";
import { consoleMail } from "./services/mail/mail.service";
import { HealthService } from "./services/health.service";
import { NotifyService } from "./services/notify/notify.service";

async function runCourseAssignmentTests() {
  console.log("\n============================================================");
  console.log("🧪 TESTING ALUMNI SERVER - WEEK 04 MVC ARCHITECTURE & TESTS");
  console.log("   Ders: Web Programlama (Assoc. Prof. Dr. Emre Akadal)");
  console.log("   Görevler: Sınıf İçi (User Modülü) & Ödev (Announcement)");
  console.log("============================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName} ${detail ? `(${detail})` : ""}`);
      failed++;
    }
  }

  // Set NODE_ENV to test to prevent duplicate listening
  process.env.NODE_ENV = "test";

  // Start app on an ephemeral port for testing
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // -------------------------------------------------------------
    // Test 1: GET /api/health
    // -------------------------------------------------------------
    console.log("--- 1. Health Endpoint Tests ---");
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert(healthRes.status === 200, "GET /api/health returns HTTP 200");
    const healthData: any = await healthRes.json();
    assert(healthData.status === "ok", "Health status is 'ok'");
    assert(healthData.checks?.database?.status === "ok" && healthData.checks?.mail?.status === "ok", "Health checks list database and mail");

    // E-posta sunucusu çökerse 503
    const realVerify = consoleMail.verify;
    consoleMail.verify = async () => { throw new Error("smtp secret-host down"); };
    HealthService.clearCache();
    const sick = await fetch(`${baseUrl}/api/health`);
    const sickText = await sick.text();
    assert(sick.status === 503 && JSON.parse(sickText).checks.mail.status === "error", "Mail server down -> /api/health returns 503");
    assert(!sickText.includes("secret-host"), "503 body does not leak the provider error");
    consoleMail.verify = realVerify;
    HealthService.clearCache();

    // Testlerin geri kalanı için yönetici girişi (seed gerekir): kısa adres + HTML oturum çerezi
    const adminCreds = { email: "admin@istanbul.edu.tr", password: "Password123!" };
    const shortLogin = await fetch(`${baseUrl}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(adminCreds),
    });
    const seedToken: string = ((await shortLogin.json()) as any)?.data?.token ?? "";
    assert(shortLogin.status === 200 && Boolean(seedToken), "POST /api/login works for the seed admin");
    const { iat, exp } = JSON.parse(Buffer.from(seedToken.split(".")[1] ?? "e30", "base64url").toString());
    if (!process.env.JWT_EXPIRES_IN || process.env.JWT_EXPIRES_IN === "1h") assert(exp - iat === 3600, "Token expires in one hour");
    const bearer = { "Content-Type": "application/json", Authorization: `Bearer ${seedToken}` };
    const shortMe = await fetch(`${baseUrl}/api/me`, { headers: bearer });
    assert(shortMe.status === 200 && !(await shortMe.text()).includes("passwordHash"), "GET /api/me returns the user without the hash");
    assert(typeof healthData.uptime === "object", "Health response includes uptime object");
    assert(typeof healthData.memory === "object", "Health response includes memory details");

    // -------------------------------------------------------------
    // Test 2: Alumni Module (Week 03 In-Memory CRUD)
    // -------------------------------------------------------------
    console.log("\n--- 2. Alumni In-Memory CRUD Tests ---");
    alumniStore.resetToDefault();

    const alumniListRes = await fetch(`${baseUrl}/api/alumni`);
    assert(alumniListRes.status === 200, "GET /api/alumni returns HTTP 200");
    const alumniList: any = await alumniListRes.json();
    assert(Array.isArray(alumniList), "GET /api/alumni returns JSON array");
    assert(alumniList.length === 4, `Initial seed has 4 records (got ${alumniList.length})`);

    // -------------------------------------------------------------
    // Test 3: Bölüm 1 - User Model & ApiUserController (REST API)
    // -------------------------------------------------------------
    console.log("\n--- 3. User JSON REST API Tests (/api/users) ---");
    userModel.reset();

    // 3.1 GET /api/users
    const apiUsersRes = await fetch(`${baseUrl}/api/users`);
    assert(apiUsersRes.status === 200, "GET /api/users returns HTTP 200");
    const apiUsers: any = await apiUsersRes.json();
    assert(Array.isArray(apiUsers), "GET /api/users returns JSON array");
    assert(apiUsers.length >= 5, `Initial users count is at least 5 (got ${apiUsers.length})`);
    // Kullanıcı id'leri DB'de UUID ve sıralama id'ye göre olduğu için "ilk kullanıcı" sabit değil;
    // seed kullanıcısını isimle bulup id'sini sonraki testlerde kullanıyoruz.
    const elif = apiUsers.find((u: any) => u.name === "Elif Kaya");
    assert(Boolean(elif), "Seed user 'Elif Kaya' exists in GET /api/users");
    const elifId = elif ? String(elif.id) : "1";

    // 3.2 POST /api/users (201 Created)
    const newUserPayload = {
      name: "Cahit Arf",
      email: "cahit.arf@istanbul.edu.tr",
      role: "Faculty",
      graduationYear: 1932,
      department: "Matematik",
      company: "TÜBİTAK",
    };
    const createUserRes = await fetch(`${baseUrl}/api/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUserPayload),
    });
    assert(createUserRes.status === 201, "POST /api/users returns HTTP 201 Created");
    const createdUser: any = await createUserRes.json();
    assert(createdUser.name === "Cahit Arf", "Created user name matches");
    assert(createdUser.graduationYear === 1932, "Created user graduationYear matches");
    const createdUserId = createdUser.id;

    // 3.3 GET /api/users/:id
    const getUserRes = await fetch(`${baseUrl}/api/users/${createdUserId}`);
    assert(getUserRes.status === 200, `GET /api/users/${createdUserId} returns HTTP 200`);
    const fetchedUser: any = await getUserRes.json();
    assert(fetchedUser.id === createdUserId, "Fetched user ID matches");

    // Yetki kuralları: herkese açık uç nokta rol veremez, yazma işlemleri giriş ister
    assert(createdUser.role === "Alumni", "POST /api/users ignores a client-sent Faculty/Admin role");
    const dupUser = await fetch(`${baseUrl}/api/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUserPayload),
    });
    assert(dupUser.status === 409, "POST /api/users with the same email returns 409");
    for (const method of ["PUT", "PATCH", "DELETE"]) {
      const r = await fetch(`${baseUrl}/api/users/${createdUserId}`, { method });
      assert(r.status === 401, `${method} /api/users/:id without token returns 401`);
    }

    // 3.4 PUT /api/users/:id
    const putUserRes = await fetch(`${baseUrl}/api/users/${createdUserId}`, {
      method: "PUT",
      headers: bearer,
      body: JSON.stringify({
        name: "Ord. Prof. Dr. Cahit Arf",
        email: "cahit.arf@istanbul.edu.tr",
        role: "Faculty",
        graduationYear: 1932,
        department: "Matematik",
        company: "TÜBİTAK",
      }),
    });
    assert(putUserRes.status === 200, "PUT /api/users/:id returns HTTP 200");
    const putUserData: any = await putUserRes.json();
    assert(putUserData.name === "Ord. Prof. Dr. Cahit Arf", "PUT updated user name");

    // 3.5 PATCH /api/users/:id
    const patchUserRes = await fetch(`${baseUrl}/api/users/${createdUserId}`, {
      method: "PATCH",
      headers: bearer,
      body: JSON.stringify({ company: "ODTÜ & TÜBİTAK", role: "Admin" }),
    });
    assert(patchUserRes.status === 200, "PATCH /api/users/:id returns HTTP 200");
    const patchUserData: any = await patchUserRes.json();
    assert(patchUserData.company === "ODTÜ & TÜBİTAK", "PATCH updated user company");
    assert(patchUserData.role === "Alumni", "PATCH /api/users/:id never changes the role");
    assert(patchUserData.name === "Ord. Prof. Dr. Cahit Arf", "PATCH preserved user name");

    // ------------------------------------------------------------------
    // 3.J Job Postings & Applications (yalnızca veritabanı bağlıyken)
    // ------------------------------------------------------------------
    let dbReady = true;
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      dbReady = false;
    }

    let createdJobId: number | null = null;
    let applicantId: string | null = null;
    let adminToken = "";
    let applicantToken = "";

    if (!dbReady) {
      console.log("⚠️  Veritabanı yok: jobs/applications testleri atlandı.");
    } else {
      console.log("\n--- 3.J Jobs & Applications API Tests ---");
      const json = (body: unknown) => ({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const unknownUser = "00000000-0000-0000-0000-000000000000";
      const authed = (token: string, body?: unknown, method = "POST") => ({
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });

      // Seed yöneticisiyle giriş (ilanları başkası adına açabilmek için ADMIN)
      const adminLogin: any = await (
        await fetch(`${baseUrl}/api/auth/login`, json({ email: "admin@istanbul.edu.tr", password: "Password123!" }))
      ).json();
      adminToken = adminLogin?.data?.token ?? "";
      assert(Boolean(adminToken), "Seed admin can log in (POST /api/auth/login)");

      // POST /api/users/:id/jobs
      const noTokenJob = await fetch(`${baseUrl}/api/users/${createdUserId}/jobs`, json({ title: "x", company: "y" }));
      assert(noTokenJob.status === 401, "POST /api/users/:id/jobs without token returns 401");
      const jobRes = await fetch(
        `${baseUrl}/api/users/${createdUserId}/jobs`,
        authed(adminToken, { title: "Test Engineer", company: "TÜBİTAK", location: "Ankara", description: "Test ilanı" })
      );
      assert(jobRes.status === 201, "POST /api/users/:id/jobs returns 201");
      const job: any = await jobRes.json();
      createdJobId = job.id;
      assert(Number.isInteger(job.id) && job.authorId === createdUserId, "Created job has INT id and correct authorId");

      const badJobRes = await fetch(`${baseUrl}/api/users/${createdUserId}/jobs`, authed(adminToken, { title: "Eksik" }));
      assert(badJobRes.status === 400, "POST /api/users/:id/jobs with missing fields returns 400");

      const unknownJobRes = await fetch(
        `${baseUrl}/api/users/${unknownUser}/jobs`,
        authed(adminToken, { title: "x", company: "x", location: "x", description: "x" })
      );
      assert(unknownJobRes.status === 404, "POST /api/users/:id/jobs for unknown user returns 404");

      // GET /api/users/:id/jobs
      const listJobsRes = await fetch(`${baseUrl}/api/users/${createdUserId}/jobs`);
      const listJobs: any = await listJobsRes.json();
      assert(listJobsRes.status === 200 && listJobs.length === 1, "GET /api/users/:id/jobs lists the user's job");
      const unknownListRes = await fetch(`${baseUrl}/api/users/${unknownUser}/jobs`);
      assert(unknownListRes.status === 404, "GET /api/users/:id/jobs for unknown user returns 404");

      // GET /api/users/:id contains jobs
      const withJobs: any = await (await fetch(`${baseUrl}/api/users/${createdUserId}`)).json();
      assert(Array.isArray(withJobs.jobs) && withJobs.jobs[0]?.id === createdJobId, "GET /api/users/:id includes the user's jobs");

      // Başvuran kullanıcı: /api/auth/register ile kayıt olur, token alır
      const applicantEmail = `basvuran.${Date.now()}@ogr.iu.edu.tr`;
      const registerBody = {
        firstName: "Test",
        lastName: "Başvuran",
        email: applicantEmail,
        password: "Sifre1234",
        role: "STUDENT",
        department: "İktisat",
        graduationYear: 2027,
        acceptTerms: true,
      };
      const applicantRes = await fetch(`${baseUrl}/api/auth/register`, json(registerBody));
      const applicant: any = await applicantRes.json();
      assert(applicantRes.status === 201 && !applicant.data?.token, "POST /api/auth/register returns 201 without a token");
      applicantId = applicant.data?.user?.id ?? null;

      // E-posta doğrulama: doğrulanmadan giriş yok
      const tryLogin = (password: string) => fetch(`${baseUrl}/api/auth/login`, json({ email: applicantEmail, password }));
      const mailToken = () =>
        consoleMail.outbox.find((m) => m.to === applicantEmail && m.category === "verify-email")?.text.match(/token=([a-f0-9]{64})/)?.[1] ?? "";
      assert((await tryLogin("Sifre1234")).status === 403, "Unverified user with the right password gets 403");
      assert((await tryLogin("yanlis123")).status === 401, "Unverified user with a wrong password still gets 401");
      const firstToken = mailToken();
      assert(firstToken.length === 64, "Register e-mails a verification link");
      const storedVerify = await prisma.emailVerification.findFirst({ where: { userId: applicantId! } });
      assert(storedVerify?.tokenHash !== firstToken, "Only the hash of the verification token is stored");

      const resend = (email: string) => fetch(`${baseUrl}/api/auth/resend-verification`, json({ email }));
      await resend(applicantEmail);
      assert(mailToken() === firstToken, "Resend within a minute sends no second e-mail");
      await prisma.emailVerification.updateMany({ where: { userId: applicantId! }, data: { createdAt: new Date(Date.now() - 120_000) } });
      const resendKnown: any = await (await resend(applicantEmail)).json();
      const resendUnknown: any = await (await resend("kimse.yok@ogr.iu.edu.tr")).json();
      assert(resendKnown.message === resendUnknown.message, "Resend answers the same for known and unknown e-mails");
      const secondToken = mailToken();
      const verify = (token: string) => fetch(`${baseUrl}/api/auth/verify-email`, json({ token }));
      assert(secondToken !== firstToken && (await verify(firstToken)).status === 400, "A new link invalidates the old one");

      await prisma.emailVerification.updateMany({ where: { userId: applicantId!, usedAt: null }, data: { expiresAt: new Date(Date.now() - 1000) } });
      assert((await verify(secondToken)).status === 400, "An expired verification link returns 400");
      await prisma.emailVerification.updateMany({ where: { userId: applicantId!, usedAt: null }, data: { expiresAt: new Date(Date.now() + 60_000) } });
      assert((await verify(secondToken)).status === 200, "POST /api/auth/verify-email returns 200");
      assert((await verify(secondToken)).status === 400, "A verification link works only once");
      const firstLogin: any = await (await tryLogin("Sifre1234")).json();
      applicantToken = firstLogin.data?.token ?? "";
      assert(Boolean(applicantToken), "After verification the user can log in");

      // Sahiplik: başkasının kaydı ve silme
      const patchOther = await fetch(`${baseUrl}/api/users/${createdUserId}`, authed(applicantToken, { company: "x" }, "PATCH"));
      assert(patchOther.status === 403, "PATCH another user returns 403");
      const deleteOther = await fetch(`${baseUrl}/api/users/${createdUserId}`, authed(applicantToken, undefined, "DELETE"));
      assert(deleteOther.status === 403, "DELETE /api/users/:id by a non-admin returns 403");
      const studentAnnounce = await fetch(`${baseUrl}/api/announcements`, authed(applicantToken, { title: "x", content: "x", author: "x" }));
      assert(studentAnnounce.status === 403, "Student cannot publish an announcement (403)");

      // Telegram: çökse de ilan kaydedilir, token terminale yazılmaz
      const realFetch = globalThis.fetch;
      const realError = console.error;
      const telegramCalls: string[] = [];
      let errorOutput = "";
      process.env.TELEGRAM_BOT_TOKEN = "gizli-bot-token";
      process.env.TELEGRAM_CHAT_ID = "1";
      globalThis.fetch = (async (url: any, init: any) => {
        if (!String(url).includes("api.telegram.org")) return realFetch(url, init);
        telegramCalls.push(String(init.body));
        throw new Error(`connect failed ${url}`);
      }) as typeof fetch;
      console.error = (...args: unknown[]) => { errorOutput += args.join(" "); };
      const jobWhileDown = await realFetch(
        `${baseUrl}/api/users/${createdUserId}/jobs`,
        authed(adminToken, { title: "Telegram Test", company: "ACME" })
      );
      const sent = await NotifyService.send("x");
      globalThis.fetch = realFetch;
      console.error = realError;
      delete process.env.TELEGRAM_BOT_TOKEN;
      delete process.env.TELEGRAM_CHAT_ID;
      assert(jobWhileDown.status === 201 && sent === false, "Telegram down -> the job is still saved (201)");
      assert(telegramCalls[0]?.includes("Telegram Test"), "New job triggers a Telegram message");
      assert(errorOutput.includes("Telegram") && !errorOutput.includes("gizli-bot-token"), "Telegram error is logged without the bot token");
      const extraJob: any = await jobWhileDown.json();
      await prisma.jobPosting.delete({ where: { id: extraJob.id } });

      // Ana sayfa özeti
      const home = await fetch(`${baseUrl}/api/home`);
      const homeText = await home.text();
      const homeData = JSON.parse(homeText).data;
      assert(home.status === 200 && homeData.openJobs === (await prisma.jobPosting.count({ where: { isActive: true } })), "GET /api/home counts come from the database");
      assert(!/[\w.]+@[\w-]+\.\w/.test(homeText), "GET /api/home exposes no e-mail address");

      // POST /api/jobs/:id/applications -> 401, 201, 409, 404
      const applyNoToken = await fetch(`${baseUrl}/api/jobs/${createdJobId}/applications`, json({}));
      assert(applyNoToken.status === 401, "Application without token returns 401");
      const applyRes = await fetch(`${baseUrl}/api/jobs/${createdJobId}/applications`, authed(applicantToken, {}));
      assert(applyRes.status === 201, "POST /api/jobs/:id/applications returns 201");
      const applyAgain = await fetch(`${baseUrl}/api/jobs/${createdJobId}/applications`, authed(applicantToken, {}));
      assert(applyAgain.status === 409, "Second application by same user returns 409");
      const applyNoJob = await fetch(`${baseUrl}/api/jobs/999999/applications`, authed(applicantToken, {}));
      assert(applyNoJob.status === 404, "Application to unknown job returns 404");
      const applyNoUser = await fetch(
        `${baseUrl}/api/jobs/${createdJobId}/applications`,
        authed(adminToken, { userId: unknownUser })
      );
      assert(applyNoUser.status === 404, "Application by unknown user (admin on behalf) returns 404");

      // İki liste
      const applicants: any = await (await fetch(`${baseUrl}/api/jobs/${createdJobId}/applications`)).json();
      assert(applicants.length === 1 && applicants[0].user?.id === applicantId, "GET /api/jobs/:id/applications lists applicants");
      const myApps: any = await (
        await fetch(`${baseUrl}/api/users/${applicantId}/applications`, authed(applicantToken, undefined, "GET"))
      ).json();
      assert(myApps.length === 1 && myApps[0].job?.id === createdJobId, "GET /api/users/:id/applications lists the user's applications");

      // HTML sayfa: kullanıcının ilanları görünüyor
      const pageHtml = await (await fetch(`${baseUrl}/users/${createdUserId}`)).text();
      assert(pageHtml.includes("Test Engineer"), "GET /users/:id page shows the user's postings");

      // ------------------------------------------------------------------
      // 3.A Authentication & Authorization
      // ------------------------------------------------------------------
      console.log("\n--- 3.A Auth Tests (register, login, logout, roles) ---");
      const badRegister = await fetch(
        `${baseUrl}/api/auth/register`,
        json({ ...registerBody, email: "x", password: "123", role: "ADMIN" })
      );
      const badRegisterBody: any = await badRegister.json();
      assert(badRegister.status === 400 && badRegisterBody.error === "validation failed", "Invalid register body returns 400 validation failed");
      assert(
        Boolean(badRegisterBody.fields?.email && badRegisterBody.fields?.password && badRegisterBody.fields?.role),
        "400 lists email, password and role (ADMIN cannot self-register)"
      );
      const dupRegister = await fetch(`${baseUrl}/api/auth/register`, json(registerBody));
      assert(dupRegister.status === 409, "Register with an existing e-mail returns 409");

      const wrongLogin = await fetch(`${baseUrl}/api/auth/login`, json({ email: applicantEmail, password: "yanlis123" }));
      assert(wrongLogin.status === 401, "Login with wrong password returns 401");
      const loginRes: any = await (
        await fetch(`${baseUrl}/api/auth/login`, json({ email: applicantEmail, password: "Sifre1234" }))
      ).json();
      const sessionToken: string = loginRes?.data?.token ?? "";
      assert(
        loginRes?.data?.user?.role === "STUDENT" && !("passwordHash" in (loginRes?.data?.user ?? {})),
        "Login returns user (role, no password hash)"
      );

      const meNoToken = await fetch(`${baseUrl}/api/auth/me`);
      assert(meNoToken.status === 401, "GET /api/auth/me without token returns 401");
      const meRes = await fetch(`${baseUrl}/api/auth/me`, authed(sessionToken, undefined, "GET"));
      const me: any = await meRes.json();
      assert(meRes.status === 200 && me.data?.email === applicantEmail, "GET /api/auth/me returns the logged-in user");

      const patchMe = await fetch(`${baseUrl}/api/auth/me`, authed(sessionToken, { headline: "Stajyer adayı" }, "PATCH"));
      const patched: any = await patchMe.json();
      assert(patchMe.status === 200 && patched.data?.profile?.headline === "Stajyer adayı", "PATCH /api/auth/me updates own profile");

      const otherApps = await fetch(`${baseUrl}/api/users/${createdUserId}/applications`, authed(sessionToken, undefined, "GET"));
      assert(otherApps.status === 403, "Reading another user's applications returns 403");

      const studentAdmin = await fetch(`${baseUrl}/api/admin/users`, authed(sessionToken, undefined, "GET"));
      assert(studentAdmin.status === 403, "STUDENT on /api/admin/users returns 403");

      // Yönetici e-postayı elle onaylar
      await prisma.user.update({ where: { id: applicantId! }, data: { emailVerifiedAt: null } });
      const approveUrl = `${baseUrl}/api/admin/users/${applicantId}/approve-email`;
      const selfApprove = await fetch(approveUrl, authed(sessionToken, undefined, "PATCH"));
      const stillBlocked = await fetch(`${baseUrl}/api/login`, json({ email: applicantEmail, password: "Sifre1234" }));
      assert(selfApprove.status === 403 && stillBlocked.status === 403, "Non-admin cannot approve an e-mail");
      const approved = await fetch(approveUrl, authed(adminToken, undefined, "PATCH"));
      const nowAllowed = await fetch(`${baseUrl}/api/login`, json({ email: applicantEmail, password: "Sifre1234" }));
      assert(approved.status === 200 && nowAllowed.status === 200, "Admin approves the e-mail and the user can log in");
      const approveMissing = await fetch(`${baseUrl}/api/admin/users/yok/approve-email`, authed(adminToken, undefined, "PATCH"));
      assert(approveMissing.status === 404, "Approving an unknown user returns 404");
      const verifyBody = await (await fetch(`${baseUrl}/api/admin/users/${applicantId}/verify`, authed(adminToken, { isVerified: true }, "PATCH"))).text();
      assert(!verifyBody.includes("passwordHash"), "Admin verify response does not contain the password hash");
      const adminUsers = await fetch(
        `${baseUrl}/api/admin/users?search=${encodeURIComponent(applicantEmail)}`,
        authed(adminToken, undefined, "GET")
      );
      const adminUsersBody: any = await adminUsers.json();
      assert(adminUsers.status === 200 && adminUsersBody.data?.length === 1, "ADMIN lists and searches users");

      const promote = await fetch(`${baseUrl}/api/admin/users/${applicantId}/role`, authed(adminToken, { role: "ALUMNI" }, "PATCH"));
      assert(promote.status === 200, "ADMIN changes a user's role");
      const meAfter: any = await (await fetch(`${baseUrl}/api/auth/me`, authed(sessionToken, undefined, "GET"))).json();
      assert(meAfter.data?.role === "ALUMNI", "New role applies on the next request (role read from DB)");

      const logout = await fetch(`${baseUrl}/api/auth/logout`, authed(sessionToken, undefined, "POST"));
      assert(logout.status === 200, "POST /api/auth/logout returns 200");
      const meAfterLogout = await fetch(`${baseUrl}/api/auth/me`, authed(sessionToken, undefined, "GET"));
      assert(meAfterLogout.status === 401, "Token is rejected after logout (401)");

      const adminMe: any = await (await fetch(`${baseUrl}/api/auth/me`, authed(adminToken, undefined, "GET"))).json();
      const selfDelete = await fetch(`${baseUrl}/api/admin/users/${adminMe.data?.id}`, authed(adminToken, undefined, "DELETE"));
      assert(selfDelete.status === 409, "Admin cannot delete own account from the panel (409)");

      // ------------------------------------------------------------------
      // 3.M Mail (Controller -> MailService -> Provider; testlerde ConsoleProvider)
      // ------------------------------------------------------------------
      console.log("\n--- 3.M Mail Tests (welcome, reset password, admin test) ---");
      const welcome = consoleMail.outbox.find((m) => m.to === applicantEmail && m.category === "welcome");
      assert(Boolean(welcome), "Verifying the e-mail sends a welcome e-mail");
      assert(Boolean(welcome?.html.includes("/me")), "Welcome e-mail links to the profile page");

      const forgotKnown = await fetch(`${baseUrl}/api/auth/forgot-password`, json({ email: applicantEmail }));
      const forgotUnknown = await fetch(`${baseUrl}/api/auth/forgot-password`, json({ email: "kimse.yok@ogr.iu.edu.tr" }));
      const knownBody: any = await forgotKnown.json();
      const unknownBody: any = await forgotUnknown.json();
      assert(
        forgotKnown.status === 200 && forgotUnknown.status === 200 && knownBody.message === unknownBody.message,
        "forgot-password answers the same for known and unknown e-mails"
      );
      const resetMail = consoleMail.outbox.find((m) => m.to === applicantEmail && m.category === "password-reset");
      const resetToken = resetMail?.text.match(/token=([a-f0-9]{64})/)?.[1] ?? "";
      assert(resetToken.length === 64, "Reset e-mail contains a one-time link with a 64-char token");
      const stored = await prisma.passwordReset.findFirst({ where: { user: { email: applicantEmail } }, orderBy: { id: "desc" } });
      assert(Boolean(stored) && stored!.tokenHash !== resetToken, "Only the token hash is stored in password_resets");

      const weakReset = await fetch(`${baseUrl}/api/auth/reset-password`, json({ token: resetToken, password: "kisa" }));
      assert(weakReset.status === 400, "Reset with a weak password returns 400");
      const okReset = await fetch(`${baseUrl}/api/auth/reset-password`, json({ token: resetToken, password: "YeniSifre2026" }));
      assert(okReset.status === 200, "Reset with a valid token returns 200");
      const reuse = await fetch(`${baseUrl}/api/auth/reset-password`, json({ token: resetToken, password: "BaskaSifre2026" }));
      assert(reuse.status === 400, "A reset link works only once (400 on reuse)");
      const oldPw = await fetch(`${baseUrl}/api/auth/login`, json({ email: applicantEmail, password: "Sifre1234" }));
      const newPw = await fetch(`${baseUrl}/api/auth/login`, json({ email: applicantEmail, password: "YeniSifre2026" }));
      assert(oldPw.status === 401 && newPw.status === 200, "After reset the old password fails and the new one works");
      assert(
        consoleMail.outbox.some((m) => m.to === applicantEmail && m.category === "password-changed"),
        "A 'password changed' notice is e-mailed"
      );

      const mailStatus: any = await (await fetch(`${baseUrl}/api/admin/mail/status`, authed(adminToken, undefined, "GET"))).json();
      assert(mailStatus.data?.provider === "console", "GET /api/admin/mail/status reports the active provider");
      const mailTest = await fetch(`${baseUrl}/api/admin/mail/test`, authed(adminToken, { to: "test@ogr.iu.edu.tr" }));
      assert(mailTest.status === 200, "ADMIN can send a test e-mail (POST /api/admin/mail/test)");
      assert(consoleMail.outbox[0]?.to === "test@ogr.iu.edu.tr" && consoleMail.outbox[0]?.category === "test", "Test e-mail reaches the provider");
      const newLogin: any = await (await fetch(`${baseUrl}/api/auth/login`, json({ email: applicantEmail, password: "YeniSifre2026" }))).json();
      const studentMail = await fetch(`${baseUrl}/api/admin/mail/test`, authed(newLogin.data?.token ?? "", {}));
      assert(studentMail.status === 403, "Non-admin cannot send a test e-mail (403)");

      // İkinci dış servis: Gravatar
      const meAvatar: any = await (await fetch(`${baseUrl}/api/auth/me`, authed(adminToken, undefined, "GET"))).json();
      assert(
        /^https:\/\/www\.gravatar\.com\/avatar\/[a-f0-9]{32}\?/.test(meAvatar.data?.avatarUrl ?? ""),
        "GET /api/auth/me includes a Gravatar avatarUrl (AvatarService -> GravatarProvider)"
      );
    }

    // 3.6 DELETE /api/users/:id
    const deleteUserRes = await fetch(`${baseUrl}/api/users/${createdUserId}`, {
      method: "DELETE",
      headers: bearer,
    });
    assert(deleteUserRes.status === 200, "DELETE /api/users/:id returns HTTP 200");
    const deleteUserBody: any = await deleteUserRes.json();
    assert(deleteUserBody.success === true, "DELETE response indicates success");

    // 3.7 Verify 404 after delete
    const verifyUserGone = await fetch(`${baseUrl}/api/users/${createdUserId}`);
    assert(verifyUserGone.status === 404, "Subsequent GET /api/users/:id returns 404 Not Found");

    // 3.8 Delete rule: yazar silinince ilanı ve başvuruları da silinir (CASCADE)
    if (dbReady && createdJobId !== null) {
      const jobGone = await fetch(`${baseUrl}/api/jobs/${createdJobId}/applications`);
      assert(jobGone.status === 404, "Delete rule: author deleted -> job (and its applications) deleted");
      const appsLeft = await prisma.application.count({ where: { jobId: createdJobId } });
      assert(appsLeft === 0, "Delete rule: no orphan applications left");
      if (applicantId) await prisma.user.delete({ where: { id: applicantId } }).catch(() => undefined);
    }

    // -------------------------------------------------------------
    // Test 4: Bölüm 1 - User View Layer Tests (/users)
    // -------------------------------------------------------------
    console.log("\n--- 4. User HTML View Layer Tests (/users) ---");

    // 4.1 GET /users -> Listing HTML
    const usersViewRes = await fetch(`${baseUrl}/users`);
    assert(usersViewRes.status === 200, "GET /users returns HTTP 200");
    const usersHtml = await usersViewRes.text();
    assert(usersHtml.includes("Kullanıcı yönetimi"), "GET /users contains 'Kullanıcı yönetimi' title");
    assert(usersHtml.includes("Elif Kaya"), "GET /users contains seed user 'Elif Kaya'");
    assert(usersHtml.includes("<table"), "GET /users renders HTML table");

    // Yazma sayfaları oturum ister
    const form = (path: string, body: Record<string, string>, cookie = "") =>
      fetch(`${baseUrl}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: cookie },
        body: new URLSearchParams(body).toString(),
        redirect: "manual",
      });
    const guestForm = await fetch(`${baseUrl}/users/new`, { redirect: "manual" });
    assert(guestForm.status === 303 && guestForm.headers.get("location") === "/login?next=%2Fusers%2Fnew", "Guest on /users/new is sent to /login");
    const guestDelete = await form(`/users/${elifId}/delete`, {});
    assert(guestDelete.headers.get("location")?.startsWith("/login") === true, "Guest cannot delete a user from the page");
    const badPageLogin = await form("/login", { email: adminCreds.email, password: "yanlis123" });
    assert(badPageLogin.status === 401, "POST /login with a wrong password returns 401");
    const pageLogin = await form("/login", { ...adminCreds, next: "//evil.example" });
    const setCookie = pageLogin.headers.get("set-cookie") ?? "";
    assert(/HttpOnly/i.test(setCookie) && /SameSite=Lax/i.test(setCookie), "Session cookie is HttpOnly and SameSite=Lax");
    assert(pageLogin.headers.get("location") === "/users", "POST /login does not redirect to another site");
    const cookie = setCookie.split(";")[0];
    const facultyLogin = await form("/login", { email: "elif.kaya@istanbul.edu.tr", password: adminCreds.password });
    const alumniCookie = (facultyLogin.headers.get("set-cookie") ?? "").split(";")[0];
    assert((await form(`/users/${elifId}/delete`, {}, alumniCookie)).status === 403, "Non-admin gets 403 on user pages that write");

    // 4.2 GET /users/new -> Create Form HTML
    const userNewFormRes = await fetch(`${baseUrl}/users/new`, { headers: { Cookie: cookie } });
    assert(userNewFormRes.status === 200, "GET /users/new returns HTTP 200");
    const userNewHtml = await userNewFormRes.text();
    assert(userNewHtml.includes("<form"), "GET /users/new renders HTML form");
    assert(userNewHtml.includes('name="name"'), "Form includes 'name' input field");

    // 4.3 POST /users -> Create User via HTML Form (redirects 302 to /users)
    const postUserFormRes = await fetch(`${baseUrl}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: cookie },
      body: new URLSearchParams({
        name: "Halide Edib Adıvar",
        email: "halide.edib@istanbul.edu.tr",
        role: "Faculty",
        graduationYear: "1918",
        department: "Edebiyat Fakültesi",
        company: "İstanbul Üniversitesi",
      }).toString(),
      redirect: "manual", // Don't auto-follow to check 302 redirect
    });
    assert(postUserFormRes.status === 302, "POST /users returns HTTP 302 Redirect");
    const location = postUserFormRes.headers.get("location");
    assert(Boolean(location && location.includes("/users")), "POST /users redirects to /users");

    await prisma.user.deleteMany({ where: { email: "halide.edib@istanbul.edu.tr" } }).catch(() => undefined);

    // 4.4 GET /users/:id -> User Detail View
    const userDetailRes = await fetch(`${baseUrl}/users/${elifId}`);
    assert(userDetailRes.status === 200, "GET /users/:id returns HTTP 200");
    const userDetailHtml = await userDetailRes.text();
    assert(userDetailHtml.includes("Elif Kaya"), "GET /users/:id shows user detail 'Elif Kaya'");
    assert(userDetailHtml.includes("Junior Backend Developer"), "GET /users/:id shows Elif's seeded job posting");

    // 4.5 GET /users/:id/edit -> User Edit Form View
    const userEditFormRes = await fetch(`${baseUrl}/users/${elifId}/edit`, { headers: { Cookie: cookie } });
    assert(userEditFormRes.status === 200, "GET /users/:id/edit returns HTTP 200");
    const userEditHtml = await userEditFormRes.text();
    assert(userEditHtml.includes(`action="/users/${elifId}/edit"`), "Edit form action is /users/:id/edit");

    // -------------------------------------------------------------
    // Test 5: Bölüm 2 - Homework Announcement Model & REST API
    // -------------------------------------------------------------
    console.log("\n--- 5. Announcement REST API Tests (/api/announcements) ---");
    announcementModel.reset();

    // 5.1 GET /api/announcements
    const apiAnnounceRes = await fetch(`${baseUrl}/api/announcements`);
    assert(apiAnnounceRes.status === 200, "GET /api/announcements returns HTTP 200");
    const apiAnnouncements: any = await apiAnnounceRes.json();
    assert(Array.isArray(apiAnnouncements), "GET /api/announcements returns JSON array");
    assert(apiAnnouncements.length >= 4, `Initial announcements count is at least 4 (got ${apiAnnouncements.length})`);

    // 5.2 POST /api/announcements (201 Created)
    const newAnnouncePayload = {
      title: "Bahar Şenliği 2026 Duyurusu",
      content: "Geleneksel Beyazıt Kampüsü Bahar Şenlikleri Mayıs ayında yapılacaktır.",
      author: "Öğrenci Kültür Merkezi",
      category: "Event",
      priority: "High",
    };
    const guestApiAnnounce = await fetch(`${baseUrl}/api/announcements`, { method: "POST" });
    assert(guestApiAnnounce.status === 401, "POST /api/announcements without token returns 401");
    const createAnnounceRes = await fetch(`${baseUrl}/api/announcements`, {
      method: "POST",
      headers: bearer,
      body: JSON.stringify(newAnnouncePayload),
    });
    assert(createAnnounceRes.status === 201, "POST /api/announcements returns HTTP 201 Created");
    const createdAnnounce: any = await createAnnounceRes.json();
    assert(createdAnnounce.title === "Bahar Şenliği 2026 Duyurusu", "Created announcement title matches");
    const announceId = createdAnnounce.id;

    // 5.3 GET /api/announcements/:id
    const getAnnounceRes = await fetch(`${baseUrl}/api/announcements/${announceId}`);
    assert(getAnnounceRes.status === 200, `GET /api/announcements/${announceId} returns HTTP 200`);
    const fetchedAnnounce: any = await getAnnounceRes.json();
    assert(fetchedAnnounce.id === announceId, "Fetched announcement ID matches");

    // 5.4 PUT /api/announcements/:id
    const putAnnounceRes = await fetch(`${baseUrl}/api/announcements/${announceId}`, {
      method: "PUT",
      headers: bearer,
      body: JSON.stringify({
        title: "Bahar Şenliği 2026 (Tarih Güncellendi)",
        content: "Şenlikler 20-22 Mayıs tarihleri arasında yapılacaktır.",
        author: "Öğrenci Kültür Merkezi",
        category: "Event",
        priority: "High",
      }),
    });
    assert(putAnnounceRes.status === 200, "PUT /api/announcements/:id returns HTTP 200");
    const putAnnounceData: any = await putAnnounceRes.json();
    assert(putAnnounceData.title === "Bahar Şenliği 2026 (Tarih Güncellendi)", "PUT updated title");

    // 5.5 PATCH /api/announcements/:id
    const patchAnnounceRes = await fetch(`${baseUrl}/api/announcements/${announceId}`, {
      method: "PATCH",
      headers: bearer,
      body: JSON.stringify({ priority: "Medium" }),
    });
    assert(patchAnnounceRes.status === 200, "PATCH /api/announcements/:id returns HTTP 200");
    const patchAnnounceData: any = await patchAnnounceRes.json();
    assert(patchAnnounceData.priority === "Medium", "PATCH updated priority to Medium");

    // 5.6 DELETE /api/announcements/:id
    const deleteAnnounceRes = await fetch(`${baseUrl}/api/announcements/${announceId}`, {
      method: "DELETE",
      headers: bearer,
    });
    assert(deleteAnnounceRes.status === 200, "DELETE /api/announcements/:id returns HTTP 200");

    // 5.7 Verify 404 after delete
    const verifyAnnounceGone = await fetch(`${baseUrl}/api/announcements/${announceId}`);
    assert(verifyAnnounceGone.status === 404, "Subsequent GET /api/announcements/:id returns 404");

    // -------------------------------------------------------------
    // Test 6: Bölüm 2 - Homework Announcement Management Interface (/announcements)
    // -------------------------------------------------------------
    console.log("\n--- 6. Homework Announcement Management Interface (/announcements) ---");

    // 6.1 GET /announcements -> Management Board UI
    const announceUiRes = await fetch(`${baseUrl}/announcements`);
    assert(announceUiRes.status === 200, "GET /announcements returns HTTP 200");
    const announceUiHtml = await announceUiRes.text();
    assert(announceUiHtml.includes("<h1 class=\"page-title\">Duyurular</h1>"), "GET /announcements contains panel title");
    assert(announceUiHtml.includes("Yeni duyuru yayınla"), "GET /announcements contains new announcement button");

    // 6.2 GET /announcements/new -> New Form UI
    const announceNewFormRes = await fetch(`${baseUrl}/announcements/new`, { headers: { Cookie: cookie } });
    assert(announceNewFormRes.status === 200, "GET /announcements/new returns HTTP 200");
    const announceNewHtml = await announceNewFormRes.text();
    assert(announceNewHtml.includes('name="title"'), "Form includes 'title' input");
    assert(announceNewHtml.includes('name="content"'), "Form includes 'content' textarea");

    // 6.3 POST /announcements -> Form submit
    const postAnnounceFormRes = await fetch(`${baseUrl}/announcements`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: cookie },
      body: new URLSearchParams({
        title: "Test Arayüz Duyurusu",
        content: "Arayüz üzerinden test duyurusu oluşturuldu.",
        author: "Sistem Test Kullanıcısı",
        category: "General",
        priority: "Low",
      }).toString(),
      redirect: "manual",
    });
    assert(postAnnounceFormRes.status === 302, "POST /announcements returns HTTP 302 Redirect");
    const guestAnnounce = await form("/announcements", { title: "x", content: "x", author: "x" });
    assert(guestAnnounce.headers.get("location")?.startsWith("/login") === true, "Guest cannot publish an announcement");
    await form("/logout", {}, cookie);
    const afterLogout = await fetch(`${baseUrl}/users/new`, { headers: { Cookie: cookie }, redirect: "manual" });
    assert(afterLogout.status === 303, "The session cookie stops working after logout");

    // 6.4 GET /announcements/1 -> Detail UI
    const announceDetailRes = await fetch(`${baseUrl}/announcements/1`);
    assert(announceDetailRes.status === 200, "GET /announcements/1 returns HTTP 200");
    const announceDetailHtml = await announceDetailRes.text();
    assert(announceDetailHtml.includes("Mezunlar Buluşması"), "Detail view contains announcement content");

    // -------------------------------------------------------------
    // Test 7: Swagger / OpenAPI Documentation
    // -------------------------------------------------------------
    console.log("\n--- 7. Swagger Documentation Verification ---");
    const swaggerJsonRes = await fetch(`${baseUrl}/api/swagger.json`);
    assert(swaggerJsonRes.status === 200, "GET /api/swagger.json returns HTTP 200");
    const swaggerJson: any = await swaggerJsonRes.json();
    assert(Boolean(swaggerJson.paths["/api/users"]), "Swagger paths include /api/users");
    assert(Boolean(swaggerJson.paths["/users"]), "Swagger paths include /users (View)");
    assert(Boolean(swaggerJson.paths["/api/announcements"]), "Swagger paths include /api/announcements");
    assert(Boolean(swaggerJson.paths["/announcements"]), "Swagger paths include /announcements (View)");
    assert(Boolean(swaggerJson.paths["/api/alumni"]), "Swagger paths include /api/alumni");
    assert(Boolean(swaggerJson.paths["/api/health"]), "Swagger paths include /api/health");
    assert(Boolean(swaggerJson.paths["/api/login"]?.post && swaggerJson.paths["/api/admin/users"]?.get), "Swagger lists auth and admin endpoints");

    // -------------------------------------------------------------
    // Test 8: Utility Routes (Whiteboard Tasks 1-4)
    // -------------------------------------------------------------
    console.log("\n--- 8. Utility Endpoints Tests ---");
    // 8.1 GET / -> "ok"
    const rootRes = await fetch(`${baseUrl}/`);
    assert(rootRes.status === 200, "GET / returns HTTP 200");
    const rootText = await rootRes.text();
    assert(rootText === "ok", `GET / response is 'ok' (got '${rootText}')`);

    // 8.2 GET /hello -> "Hello, World!"
    const helloWorldRes = await fetch(`${baseUrl}/hello`);
    assert(helloWorldRes.status === 200, "GET /hello returns HTTP 200");
    const helloWorldText = await helloWorldRes.text();
    assert(helloWorldText === "Hello, World!", `GET /hello response is 'Hello, World!' (got '${helloWorldText}')`);

    // 8.3 GET /hello/emre -> "Hello, Emre!"
    const helloRes = await fetch(`${baseUrl}/hello/emre`);
    assert(helloRes.status === 200, "GET /hello/emre returns HTTP 200");
    const helloText = await helloRes.text();
    assert(helloText === "Hello, Emre!", `GET /hello/emre response is 'Hello, Emre!' (got '${helloText}')`);

    // 8.4 GET /sum/15/27 -> "42"
    const sumRes = await fetch(`${baseUrl}/sum/15/27`);
    assert(sumRes.status === 200, "GET /sum/15/27 returns HTTP 200");
    const sumText = await sumRes.text();
    assert(sumText === "42", `GET /sum/15/27 response is '42' (got '${sumText}')`);

    // -------------------------------------------------------------
    // Test 9: Middlewares (validation, 404 guardian, 5xx guardian)
    // -------------------------------------------------------------
    console.log("\n--- 9. Middleware Tests (invalid requests) ---");
    const post = (body: string) => ({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    const anyUser = "00000000-0000-0000-0000-000000000000";

    // 9.1 Validation: title & company zorunlu
    const noAuth = await fetch(`${baseUrl}/api/users/${anyUser}/jobs`, post("{}"));
    const noAuthBody: any = await noAuth.json();
    assert(noAuth.status === 401 && noAuthBody.error === "unauthorized", "Auth middleware: no token -> 401 before validation");
    // Doğrulama testleri yönetici token'ı ister (veritabanı yoksa yalnızca 401 kontrolü yapılır)
    const withAuth = (body: string) => ({
      ...post(body),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminToken}` },
    });
    if (!adminToken) console.log("⚠️  Veritabanı yok: token gerektiren doğrulama testleri atlandı.");
    if (adminToken) {
    const vEmpty = await fetch(`${baseUrl}/api/users/${anyUser}/jobs`, withAuth("{}"));
    const vEmptyBody: any = await vEmpty.json();
    assert(vEmpty.status === 400, "Empty job body returns 400 (validation runs before controller)");
    assert(vEmptyBody.error === "validation failed", "400 body has error: 'validation failed'");
    assert(Boolean(vEmptyBody.fields?.title && vEmptyBody.fields?.company), "400 body lists title and company in fields");
    assert(!vEmptyBody.fields?.location && !vEmptyBody.fields?.description, "location/description are optional");

    // 9.2 Validation: title en fazla 120 karakter
    const vLong = await fetch(
      `${baseUrl}/api/users/${anyUser}/jobs`,
      withAuth(JSON.stringify({ title: "x".repeat(121), company: "ACME" }))
    );
    const vLongBody: any = await vLong.json();
    assert(vLong.status === 400 && /120/.test(vLongBody.fields?.title ?? ""), "Title longer than 120 chars returns 400");
    }

    // 9.3 Bozuk JSON -> 400 (500 değil)
    const badJson = await fetch(`${baseUrl}/api/users/${anyUser}/jobs`, post("{ title: "));
    const badJsonBody: any = await badJson.json();
    assert(badJson.status === 400 && badJsonBody.error === "invalid JSON", "Malformed JSON body returns 400 invalid JSON");

    // 9.4 404 Guardian: API -> JSON + reason
    const nfApi = await fetch(`${baseUrl}/api/does-not-exist`);
    const nfApiBody: any = await nfApi.json();
    assert(nfApi.status === 404, "Unknown API route returns 404");
    assert(nfApiBody.reason === "No route matches GET /api/does-not-exist", "404 JSON includes a reason");

    // 9.5 404 Guardian: tarayıcı -> /404 sayfasına redirect
    const nfPage = await fetch(`${baseUrl}/no/such/page`, { headers: { Accept: "text/html" }, redirect: "manual" });
    assert(nfPage.status === 302, "Unknown page from browser redirects (302)");
    assert(
      nfPage.headers.get("location") === "/404?path=%2Fno%2Fsuch%2Fpage",
      `Redirect target is /404?path=... (got ${nfPage.headers.get("location")})`
    );
    const page404 = await fetch(`${baseUrl}/404`);
    assert(page404.status === 404 && (await page404.text()).includes("Sayfa bulunamadı"), "GET /404 serves the generic 404 page");

    // 9.6 5xx Guardian: stack istemciye gitmez, error log dosyasına yazılır
    const tmpLog = path.join(os.tmpdir(), `alumni-error-${Date.now()}.log`);
    process.env.ERROR_LOG_FILE = tmpLog;
    let sentStatus = 0;
    let sentBody: any = null;
    const fakeRes: any = {
      headersSent: false,
      status(code: number) { sentStatus = code; return this; },
      json(body: any) { sentBody = body; return this; },
    };
    errorHandler(new Error("database exploded"), { method: "GET", originalUrl: "/api/boom" } as any, fakeRes, () => {});
    assert(sentStatus === 500 && sentBody?.error === "internal server error", "Unhandled error returns 500 internal server error");
    assert(!JSON.stringify(sentBody).includes("database exploded"), "500 response does not leak message/stack");
    const logged = fs.existsSync(tmpLog) ? fs.readFileSync(tmpLog, "utf8") : "";
    assert(logged.includes(sentBody?.errorId) && logged.includes("database exploded"), "5xx error written to error log with errorId + stack");
    fs.rmSync(tmpLog, { force: true });
    delete process.env.ERROR_LOG_FILE;

    console.log("\n============================================================");
    console.log(`📊 FINAL RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log("============================================================\n");

    server.close(() => {
      process.exit(failed > 0 ? 1 : 0);
    });
  } catch (error) {
    server.close();
    throw error;
  }
}

runCourseAssignmentTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
