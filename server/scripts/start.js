/**
 * Üretim başlangıcı (npm start): önce migration'lar, sonra sunucu.
 * Veritabanı henüz açılmamış olabilir (docker, uyuyan Neon); bu yüzden birkaç kez denenir.
 */
const { spawnSync } = require("child_process");
const path = require("path");

const ATTEMPTS = 10;
const prismaCli = require.resolve("prisma/build/index.js");

for (let i = 1; ; i++) {
  const { status } = spawnSync(process.execPath, [prismaCli, "migrate", "deploy"], {
    stdio: "inherit",
    cwd: path.join(__dirname, ".."),
  });
  if (status === 0) break;
  if (i === ATTEMPTS) {
    console.error("Migration uygulanamadı, sunucu başlatılmıyor.");
    process.exit(1);
  }
  console.log(`Veritabanı hazır değil, 3 sn sonra tekrar (${i}/${ATTEMPTS})`);
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 3000);
}

require("../dist/index.js");
