import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

const fixture = (name: string) => fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));

/** Buka perkara demo dari dashboard dan kembalikan base path-nya, mis. "/p/case_abc". */
async function openDemoCase(page: Page): Promise<string> {
  await page.goto("/#/dashboard");
  await expect(page.getByRole("heading", { name: "Semua perkara" })).toBeVisible();
  await page.getByText("PHK Budi Santoso", { exact: false }).first().click();
  await expect(page).toHaveURL(/#\/p\/[^/]+/);
  const m = page.url().match(/#(\/p\/[^/?]+)/);
  expect(m).not.toBeNull();
  return m![1];
}

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  (page as any)._errors = errors;
});

test.afterEach(async ({ page }) => {
  expect((page as any)._errors as string[], "tidak ada error JS di halaman").toEqual([]);
});

test("landing tampil", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page).toHaveTitle(/Kerja AI/);
});

test("dashboard menampilkan perkara demo", async ({ page }) => {
  await openDemoCase(page);
});

test("pasca-PHK: rezim JKP mengikuti tanggal PHK", async ({ page }) => {
  await page.goto("/#/pasca-phk");
  await expect(page.getByRole("heading", { name: "Navigator pasca-PHK" })).toBeVisible();
  const tanggal = page.locator('input[type="date"]').first();
  await tanggal.fill("2025-06-01");
  await expect(page.getByText("PP 6/2025 Pasal 21 · 60% × 6 bulan").first()).toBeVisible();
  await tanggal.fill("2024-12-01");
  await expect(page.getByText("PP 37/2021 asli · 45% × 3 + 25% × 3 bulan").first()).toBeVisible();
});

test("chat tanpa API key tetap menghasilkan sitasi", async ({ page }) => {
  const base = await openDemoCase(page);
  await page.goto(`/#${base}/c`);
  const box = page.getByPlaceholder(/Mode retrieval/);
  await box.fill("pesangon efisiensi mencegah kerugian");
  await box.press("Enter");
  await expect(page.locator(".msg.assistant .cite").first()).toBeVisible();
});

test("unggah dokumen teks", async ({ page }) => {
  const base = await openDemoCase(page);
  await page.goto(`/#${base}/d`);
  await page.locator('input[type="file"]').setInputFiles(fixture("surat-phk.txt"));
  await expect(page.getByText("surat-phk.txt").first()).toBeVisible();
});

test("rute penyelesaian dan alias lama tidak 404", async ({ page }) => {
  const base = await openDemoCase(page);
  for (const sub of ["/bp", "/md", "/ps", "/bb", "/ba", "/pt", "/su", "/sm", "/t", "/kd", "/c3"]) {
    await page.goto(`/#${base}${sub}`);
    await expect(page.getByText("Halaman tidak ditemukan"), sub).toHaveCount(0);
    await expect(page.locator("h1").first(), sub).toBeVisible();
  }
});

test("unggah PDF berlapis teks", async ({ page }) => {
  const base = await openDemoCase(page);
  await page.goto(`/#${base}/d`);
  await page.locator('input[type="file"]').setInputFiles(fixture("pkwt-contoh.pdf"));
  await expect(page.getByText("pkwt-contoh.pdf").first()).toBeVisible({ timeout: 15_000 });
});

test("metadata berbagi dan SEO ada", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https:\/\/.+\/$/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/og\.png$/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  for (const path of ["/robots.txt", "/sitemap.xml", "/og.png"]) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
});

test("tambah anggota hanya punya satu tombol simpan", async ({ page }) => {
  const base = await openDemoCase(page);
  await page.goto(`/#${base}/a`);
  await page.getByRole("button", { name: "Anggota", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Simpan" })).toHaveCount(0);
  await dialog.locator("input").first().fill("Sari Wulandari");
  await dialog.getByRole("button", { name: "Tambah anggota", exact: true }).click();
  await expect(page.getByText("Sari Wulandari").first()).toBeVisible();
});

test("bipartit: catat pertemuan, hitung mundur, risalah, bertahan setelah reload", async ({ page }) => {
  const base = await openDemoCase(page);
  await page.goto(`/#${base}/bp`);
  await expect(page.getByRole("heading", { name: "Bipartit", exact: true })).toBeVisible();
  await expect(page.getByText("Belum ada pertemuan")).toBeVisible();

  await page.getByRole("button", { name: "Pertemuan", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Tempat").fill("Bekasi, ruang HRD");
  await dialog.getByLabel("Pendapat pihak pekerja").fill("Minta pesangon penuh");
  await dialog.getByRole("button", { name: "Simpan pertemuan" }).click();

  await expect(page.getByTestId("bp-meeting")).toHaveCount(1);
  await expect(page.getByTestId("bp-sisa")).toHaveText("30");

  await page.getByRole("button", { name: "Risalah", exact: true }).click();
  await expect(page.getByTestId("bp-risalah")).toContainText("RISALAH PERUNDINGAN BIPARTIT");
  await expect(page.getByTestId("bp-risalah")).toContainText("Minta pesangon penuh");
  await page.getByRole("button", { name: "Simpan ke Draf" }).click();

  await page.waitForTimeout(600); // simpan ke IndexedDB di-debounce 350 ms
  await page.reload();
  await expect(page.getByTestId("bp-meeting")).toHaveCount(1);
  await page.goto(`/#${base}`);
  await expect(page.getByTestId("overview-bipartit")).toContainText("1 pertemuan");
});

test("mediasi: tenggat muncul dari pelimpahan dan sidang, bertahan setelah reload", async ({ page }) => {
  const base = await openDemoCase(page);
  await page.goto(`/#${base}/md`);
  await expect(page.getByRole("heading", { name: "Mediasi Disnaker", exact: true })).toBeVisible();

  await page.getByLabel("Tanggal pelimpahan ke mediator").fill("2025-02-10");
  await expect(page.getByTestId("md-deadline-sidang-pertama")).toContainText("2025-02-19");
  await expect(page.getByTestId("md-deadline-mediator-selesai")).toContainText("2025-03-24");

  await page.getByRole("button", { name: "Sidang", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Tanggal sidang").fill("2025-02-17");
  await dialog.getByRole("button", { name: "Simpan sidang" }).click();
  await expect(page.getByTestId("md-sidang")).toHaveCount(1);
  await expect(page.getByTestId("md-deadline-anjuran")).toContainText("2025-03-03");
  await expect(page.getByTestId("md-deadline-sidang-pertama")).toContainText("terpenuhi");

  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.getByTestId("md-sidang")).toHaveCount(1);
  await page.goto(`/#${base}`);
  await expect(page.getByTestId("overview-mediasi")).toContainText("1 sidang");
});

test("PHI: tenggat putusan dan kasasi, bertahan setelah reload", async ({ page }) => {
  const base = await openDemoCase(page);
  await page.goto(`/#${base}/ps`);
  await expect(page.getByRole("heading", { name: "Sidang PHI", exact: true })).toBeVisible();

  await page.getByLabel("Tanggal penetapan majelis").fill("2025-04-07");
  await expect(page.getByTestId("ps-deadline-sidang-pertama")).toContainText("2025-04-16");

  await page.getByRole("button", { name: "Sidang", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Tanggal sidang").fill("2025-04-14");
  await dialog.getByRole("button", { name: "Simpan sidang" }).click();
  await expect(page.getByTestId("ps-sidang")).toHaveCount(1);
  await expect(page.getByTestId("ps-deadline-putusan")).toContainText("2025-06-23");

  await page.getByLabel("Tanggal putusan dibacakan").fill("2025-06-16");
  await expect(page.getByTestId("ps-deadline-kasasi")).toContainText("2025-07-04");
  await page.getByLabel("Hadir saat putusan dibacakan").selectOption("tidak");
  await page.getByLabel("Tanggal menerima pemberitahuan putusan").fill("2025-06-23");
  await expect(page.getByTestId("ps-deadline-kasasi")).toContainText("2025-07-11");

  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.getByTestId("ps-sidang")).toHaveCount(1);
  await page.goto(`/#${base}`);
  await expect(page.getByTestId("overview-phi")).toContainText("Sudah diputus");
});

test("Bukti: katalog, matriks celah, bertahan setelah reload", async ({ page }) => {
  const base = await openDemoCase(page);
  await page.goto(`/#${base}/bb`);
  await expect(page.getByRole("heading", { name: "Bukti", exact: true })).toBeVisible();
  await expect(page.getByTestId("bb-celah")).toContainText("4 klaim tanpa bukti kuat");

  await page.getByRole("button", { name: "Bukti", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Uraian bukti").fill("PKWT No. 017");
  await dialog.getByLabel("Dokumen bukti").selectOption({ label: "PKWT_Budi_Santoso.pdf" });
  await dialog.getByLabel("Halaman bukti").fill("2");
  await dialog.getByLabel("Klaim Status hubungan kerja (PKWT/PKWTT)").check();
  await dialog.getByRole("button", { name: "Simpan bukti" }).click();

  await expect(page.getByTestId("bb-bukti")).toHaveCount(1);
  await expect(page.getByTestId("bb-bukti")).toContainText("P-1");
  await expect(page.getByTestId("bb-bukti")).toContainText("hal. 2");
  await expect(page.getByTestId("bb-celah")).toContainText("3 klaim tanpa bukti kuat");

  await page.getByLabel("Klaim baru").fill("Upah lembur");
  await page.getByRole("button", { name: "Tambah klaim" }).click();
  await expect(page.getByTestId("bb-klaim")).toHaveCount(5);

  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.getByTestId("bb-bukti")).toHaveCount(1);
  await page.goto(`/#${base}`);
  await expect(page.getByTestId("overview-bukti")).toContainText("1 bukti");
});

test("Checklist: centang per tahap dan langkah tambahan, bertahan setelah reload", async ({ page }) => {
  const base = await openDemoCase(page);
  await page.goto(`/#${base}/pt`);
  await expect(page.getByRole("heading", { name: "Checklist", exact: true })).toBeVisible();
  await expect(page.getByTestId("pt-progress-phk")).toHaveText("0/4");

  await page.getByLabel("Surat pemberitahuan PHK (maksud dan alasan) diterima atau disampaikan", { exact: true }).check();
  await expect(page.getByTestId("pt-progress-phk")).toHaveText("1/4");

  await page.getByLabel("Langkah baru Bipartit").fill("Undangan bipartit dikirim lewat surat tercatat");
  await page.getByRole("button", { name: "Tambah langkah Bipartit" }).click();
  await expect(page.getByTestId("pt-progress-bipartit")).toHaveText("0/4");

  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.getByTestId("pt-progress-phk")).toHaveText("1/4");
  await expect(page.getByTestId("pt-tahap-bipartit")).toContainText("Undangan bipartit dikirim");
  await page.goto(`/#${base}`);
  await expect(page.getByTestId("overview-checklist")).toContainText("1/16");
});

test("Risalah & PB: butir dari kalkulator, draf PB, bertahan setelah reload", async ({ page }) => {
  const base = await openDemoCase(page);
  await page.goto(`/#${base}/ba`);
  await expect(page.getByRole("heading", { name: "Risalah & Perjanjian Bersama", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Dari kalkulator" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Alasan PHK").selectOption("efisiensi-cegah");
  await dialog.getByLabel("Upah pokok").fill("5000000");
  await dialog.getByLabel("Masa kerja tahun").fill("4");
  await dialog.getByRole("button", { name: "Tambahkan butir" }).click();

  await expect(page.getByTestId("ba-butir")).toHaveCount(2);
  await expect(page.getByTestId("ba-total")).toContainText("35.000.000");

  await page.getByLabel("Tempat PB").fill("Bekasi");
  await page.getByLabel("PHI tempat pendaftaran").fill("PHI pada PN Bandung");
  await expect(page.getByTestId("ba-pb")).toContainText("PERJANJIAN BERSAMA");
  await expect(page.getByTestId("ba-pb")).toContainText("PHI pada PN Bandung");
  await expect(page.getByTestId("ba-pb")).toContainText("Pasal 7");

  await page.getByRole("button", { name: /Pendaftaran/ }).click();
  await expect(page.getByTestId("ba-langkah")).toHaveCount(4);

  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.getByTestId("ba-butir")).toHaveCount(2);
  await page.goto(`/#${base}`);
  await expect(page.getByTestId("overview-pb")).toContainText("2 butir");
});

test("Cadangan: ekspor lalu impor ke browser bersih menghasilkan data yang sama", async ({ page, browser }) => {
  const base = await openDemoCase(page);
  await page.goto(`/#${base}/pt`);
  await page.getByLabel("Langkah baru Bipartit").fill("Langkah uji cadangan");
  await page.getByRole("button", { name: "Tambah langkah Bipartit" }).click();
  await page.evaluate(() => localStorage.setItem("kerja/facts/uji-cadangan", JSON.stringify({ catatan: "fakta uji" })));
  await page.waitForTimeout(600);

  await page.goto("/#/settings");
  await expect(page.getByTestId("backup-card")).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Ekspor cadangan" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^kerja-ai-cadangan-\d{4}-\d{2}-\d{2}\.json$/);
  const file = await download.path();

  const ctx = await browser.newContext({ baseURL: "http://localhost:4173" });
  const fresh = await ctx.newPage();
  const errors: string[] = [];
  fresh.on("pageerror", (e) => errors.push(String(e)));
  await fresh.goto("/#/settings");
  await expect(fresh.getByTestId("backup-card")).toBeVisible();
  await fresh.locator('input[type=file][aria-label="Berkas cadangan"]').setInputFiles(file);
  await expect(fresh.getByTestId("backup-preview")).toContainText("Perkara");
  await fresh.getByRole("button", { name: "Ganti semua" }).click();
  await fresh.getByRole("dialog").getByRole("button", { name: "Ganti sekarang" }).click();
  await fresh.waitForTimeout(600);

  await fresh.goto(`/#${base}/pt`);
  await expect(fresh.getByTestId("pt-tahap-bipartit")).toContainText("Langkah uji cadangan");
  await fresh.reload();
  await expect(fresh.getByTestId("pt-tahap-bipartit")).toContainText("Langkah uji cadangan");
  expect(await fresh.evaluate(() => localStorage.getItem("kerja/facts/uji-cadangan"))).toContain("fakta uji");
  expect(errors).toEqual([]);
  await ctx.close();
});

test("Akun: tanpa server, halaman menjelaskan mode lokal", async ({ page }) => {
  await page.goto("/#/akun");
  await expect(page.getByRole("heading", { name: "Akun & sinkron", exact: true })).toBeVisible();
  await expect(page.getByText("Server Kerja AI belum aktif di alamat ini")).toBeVisible();
  await page.goto("/#/masuk");
  await expect(page.getByText("Tautan tidak lengkap.")).toBeVisible();
});
