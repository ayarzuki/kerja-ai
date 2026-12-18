import { CORPUS_META } from "../lib/corpus";

/* ============================================================================
   Landing copy, bilingual.
   Direct-response voice: talk to one reader in the second person, open with a
   concrete scene, make specific claims with the reason behind them, answer
   objections as questions, and leave the reader with short rules they can
   remember. No hype, no superlatives we cannot back up.
   ========================================================================== */

const P = CORPUS_META.pasal;
const B = CORPUS_META.briefs;

export const COPY = {
  id: {
    nav: ["Bayangkan", "Fitur", "Pasca-PHK", "Harga", "FAQ"],
    open: "Buka aplikasi",
    eyebrow: "Gratis · open source · data tetap di perangkat Anda",
    trust: [`${P} pasal siap dikutip`, "Tanpa akun", "Tanpa biaya langganan"],
    quick: { title: "Cek hak cepat", sub: "Geser angkanya. Hasilnya langsung dihitung di perangkat Anda.", wage: "Upah per bulan", tenure: "Masa kerja", years: "tahun", reason: "Alasan PHK", pes: "Pesangon + UPMK", jkp: "JKP per bulan", jkpNote: "× 6 bulan", more: "Lihat rincian & tenggat lengkap", reasons: [["efisiensi-cegah", "Efisiensi"], ["tutup-rugi", "Perusahaan tutup karena rugi"], ["pelanggaran-sp", "Pelanggaran setelah SP3"]] },
    h1: "Temukan pasal yang menguatkan posisi Anda — sebelum tenggatnya lewat.",
    lede: `Unggah berkasnya malam ini. Kerja AI membaca setiap halaman, mencocokkannya dengan ${P} pasal UU Ketenagakerjaan, klaster ketenagakerjaan UU Cipta Kerja, PP 35/2021, dan UU PPHI, plus ${B} ringkasan putusan PHI, lalu menjawab pertanyaan Anda dengan sitasi yang bisa Anda buka satu per satu. Besok pagi, Anda masuk ruang mediasi dengan pasal di tangan, bukan dugaan.`,
    cta: "Lihat apa yang bisa dikerjakan",
    cta2: "Coba sekarang, gratis",
    imgK: "Bayangkan ini…",
    imgH: "Tiga situasi yang mungkin pernah Anda alami.",
    imgs: [
      ["Misalnya…", "Mediasi tinggal tiga hari lagi. Di meja Anda ada PKWT empat tahun, dua surat perpanjangan, dan satu surat PHK. Anda curiga kontrak klien sudah lama berubah jadi karyawan tetap, tapi belum sempat menelusuri pasalnya.", "Unggah ketiganya. Dalam beberapa menit Anda mendapat jawaban yang menunjuk halaman kontrak dan pasal yang mengaturnya."],
      ["Atau begini…", "Perusahaan menawarkan Rp25 juta dan minta tanda tangan hari Jumat. Kedengarannya lumayan. Tapi berapa sebenarnya hak klien menurut aturan?", "Masukkan upah, masa kerja, dan alasan PHK. Kalkulator menghitung UP, UPMK, dan penggantian hak, menyebut pasalnya, dan menunjukkan selisihnya dengan tawaran."],
      ["Atau katakanlah…", "Anda sendiri yang baru di-PHK. Ada JKP, JHT, BPJS Kesehatan, dan pajak pesangon, dan masing-masing punya tenggat sendiri. Satu saja terlewat, uangnya hangus.", "Buka navigator pasca-PHK. Semua hak, nominal, dan tanggal penting tersusun di satu layar, tanpa akun dan tanpa API key."],
    ] as [string, string, string][],

    featK: "Fitur",
    featH: "Semua yang dibutuhkan, dari surat PHK sampai putusan.",
    featSub: "Setiap alat lahir dari pertanyaan yang muncul berulang kali dalam perkara ketenagakerjaan.",
    feats: [
      ["Tanya AI, dengan sumber", "Ajukan pertanyaan dengan bahasa sehari-hari. Setiap kalimat jawaban menunjuk pasal atau halaman dokumen yang bisa Anda buka."],
      ["Baca semua berkas", "PKWT, surat PHK, SP, slip gaji. Teks diekstrak di browser, halaman per halaman."],
      ["Kalkulator pesangon", "UP, UPMK, penggantian hak, dan uang pisah sesuai alasan PHK, lengkap dengan pasalnya."],
      ["Navigator pasca-PHK", "JKP, JHT, pajak pesangon, BPJS Kesehatan, dan semua tenggatnya di satu layar."],
      ["Draf surat", "Surat penolakan PHK, undangan bipartit, somasi, sampai gugatan PHI."],
      ["Bipartit → mediasi → PHI", "Setiap tahap penyelesaian punya catatan, tenggat, dan dokumen yang harus disiapkan."],
    ] as [string, string][],

    ansK: "Tapi apa bedanya dengan chatbot biasa?",
    ansH: "Tanpa sumber, tanpa jawaban.",
    ansSub: "Chatbot umum menjawab dari ingatannya, dan ingatan itu bisa salah. Kerja AI membaca berkas Anda dulu, lalu memeriksa ulang setiap kalimat sebelum sampai ke Anda.",
    ansSteps: [
      ["Baca", "Dokumen perkara diurai per halaman, jadi setiap fakta tahu asal halamannya."],
      ["Cocokkan", `Pertanyaan dicocokkan dengan ${P} pasal, ${B} ringkasan putusan, dan dokumen Anda, bukan dengan ingatan model.`],
      ["Periksa", "Agen kedua menanyakan buktinya untuk setiap kalimat. Yang tidak bisa menunjuk sumber dihapus."],
    ] as [string, string][],
    askQ: "Apakah kontrak klien sudah berubah jadi karyawan tetap?",
    askA1: "Klien tetap bekerja setelah PKWT berakhir tanpa perpanjangan tertulis,",
    askA2: "sehingga hubungan kerjanya demi hukum menjadi PKWTT.",

    ppK: "Kalau Anda sendiri yang di-PHK",
    ppH: "Hak yang tidak diklaim tepat waktu akan hangus.",
    ppSub: "Banyak pekerja kehilangan uang bukan karena tidak berhak, tapi karena tidak tahu tanggalnya. Navigator pasca-PHK menghitung hak Anda dan mengingatkan setiap tenggat, gratis, tanpa akun.",
    ppStats: [["60% × 6", "bulan uang tunai JKP"], ["1 bulan", "masa tunggu JHT"], ["6 bulan", "BPJS Kesehatan tanpa iuran"], ["0%", "pajak pesangon s.d. Rp50 juta"]],
    ppSteps: [["Hari PHK", "Minta surat PHK & paklaring"], ["+7 hari kerja", "Batas surat penolakan"], ["+1 bulan", "JHT bisa dicairkan"], ["+6 bulan", "Batas klaim JKP & BPJS Kes"]],
    ppCta: "Hitung hak saya sekarang",

    maxim: "Klaim tanpa pasal hanyalah opini.",
    maximBy: "Prinsip kerja Kerja AI",


    secK: "Bagaimana dengan kerahasiaan?",
    secH: "Berkas Anda tidak pernah meninggalkan perangkat ini.",
    secSub: "Berkas ketenagakerjaan memuat upah, alamat, dan riwayat kerja seseorang. Karena itu Kerja AI tidak punya server untuk menyimpannya, sejak hari pertama.",
    secs: [
      ["Tersimpan di browser Anda", "Perkara, dokumen, dan riwayat chat ada di IndexedDB perangkat ini. Hapus browser, hilang semua."],
      ["Tanpa akun", "Tidak ada pendaftaran, tidak ada email, tidak ada pelacakan."],
      ["Kunci milik Anda", "API key langsung ke provider pilihan Anda. Kami tidak pernah melihatnya."],
      ["Kodenya terbuka", "Lisensi MIT. Siapa pun boleh membaca, memeriksa, dan menjalankannya sendiri."],
    ],

    priceK: "Berapa biayanya?",
    priceH: "Nol rupiah. Ini alasannya.",
    priceSub: "Kerja AI dibuat sebagai alat bantu terbuka, bukan bisnis langganan. Pencarian pasal, kalkulator pesangon, dan navigator pasca-PHK berjalan tanpa API key. Untuk jawaban yang dianalisis, Anda hanya membayar token ke provider AI pilihan Anda, atau tidak sama sekali dengan Ollama lokal.",
    priceList: ["Semua fitur inti", `${P} pasal dibundel, bisa dipakai offline`, "Navigator pasca-PHK tanpa API key", "Multi-agen + verifikasi sitasi", "Bisa di-deploy sendiri"],
    priceBtn: "Mulai sekarang",
    perMonth: "per bulan, tanpa batas perkara.",

    faqK: "Masih ragu?",
    faqH: "Pertanyaan yang paling sering kami terima.",
    faqs: [
      ["Apakah data perkara saya aman?", "Dokumen diproses dan disimpan di browser Anda. Saat Anda bertanya, hanya potongan sumber yang relevan yang dikirim ke provider AI pilihan Anda, bukan seluruh berkas."],
      ["Bagaimana kalau AI-nya salah?", "Itu mungkin terjadi, dan karena itulah setiap kalimat wajib menunjuk sumbernya. Klaim tanpa dukungan dibuang oleh agen pemeriksa, dan semua sitasi bisa Anda buka sendiri. Keputusan hukum tetap di tangan Anda."],
      ["Saya baru di-PHK. Bisa pakai tanpa advokat?", "Bisa. Navigator pasca-PHK dan kalkulator pesangon bisa dipakai siapa saja tanpa akun. Untuk perselisihan, tetap minta pendampingan serikat pekerja, LBH, atau mediator Disnaker."],
      ["Apakah harus punya API key?", "Tidak untuk mencari pasal, menghitung pesangon, atau memakai navigator pasca-PHK. API key hanya diperlukan untuk jawaban yang dianalisis model."],
      ["Apakah ini pengganti advokat?", "Bukan. Ini alat riset dan produktivitas. Untuk perkara nyata, verifikasi dengan advokat dan salinan resmi peraturan."],
    ],
    closeH: "Datang ke mediasi dengan pasal di tangan.",
    foot: "Alat riset ketenagakerjaan. Bukan pengganti nasihat hukum.",
  },

  en: {
    nav: ["Imagine", "Features", "After a layoff", "Pricing", "FAQ"],
    open: "Open app",
    eyebrow: "Free · open source · your data stays on your device",
    trust: [`${P} articles ready to cite`, "No account", "No subscription"],
    quick: { title: "Quick rights check", sub: "Drag the numbers. Everything is computed on your device.", wage: "Monthly wage", tenure: "Years of service", years: "years", reason: "Termination reason", pes: "Severance + UPMK", jkp: "JKP per month", jkpNote: "× 6 months", more: "See full breakdown & deadlines", reasons: [["efisiensi-cegah", "Efficiency"], ["tutup-rugi", "Company closed due to losses"], ["pelanggaran-sp", "Misconduct after 3rd warning"]] },
    h1: "Find the article that strengthens your position — before the deadline passes.",
    lede: `Upload the file tonight. Kerja AI reads every page, matches it against ${P} articles of the Manpower Law, the labour cluster of the Job Creation Law, PP 35/2021 and the Industrial Disputes Law, plus ${B} court ruling summaries, and answers your questions with citations you can open one by one. Tomorrow morning you walk into mediation with the law in hand, not a hunch.`,
    cta: "See what it can do",
    cta2: "Try it now, free",
    imgK: "Imagine this…",
    imgH: "Three situations you may already know.",
    imgs: [
      ["For example…", "Mediation is three days away. On your desk: a four-year fixed-term contract, two extension letters and a termination letter. You suspect the contract became permanent employment long ago, but haven't had time to trace the law.", "Upload all three. Within minutes you get an answer that points to the contract page and the article that governs it."],
      ["Or how about this…", "The company offers Rp25 million and wants a signature by Friday. It sounds decent. But what is the client actually owed under the rules?", "Enter wage, tenure and termination reason. The calculator works out severance and entitlements, cites each article, and shows the gap against the offer."],
      ["Or let's say…", "You are the one who was just laid off. JKP, JHT, health cover, severance tax: each has its own deadline. Miss one and the money is gone.", "Open the after-layoff navigator. Every entitlement, amount and date sits on one screen, with no account and no API key."],
    ] as [string, string, string][],

    featK: "Features",
    featH: "Everything you need, from termination letter to ruling.",
    featSub: "Each tool answers a question that comes up again and again in employment cases.",
    feats: [
      ["Ask the AI, with sources", "Ask in plain language. Every sentence in the answer points to an article or document page you can open."],
      ["Read every file", "Contracts, termination letters, warnings, payslips. Text is extracted in your browser, page by page."],
      ["Severance calculator", "Severance, long-service pay, entitlements and separation pay by termination reason, with articles."],
      ["After-layoff navigator", "JKP, JHT, severance tax, health cover and every deadline on one screen."],
      ["Draft letters", "Layoff objections, bipartite invitations, demand letters, PHI claims."],
      ["Bipartite → mediation → PHI", "Every dispute stage gets its notes, deadlines and the documents to prepare."],
    ] as [string, string][],

    ansK: "But how is this different from a chatbot?",
    ansH: "No source, no answer.",
    ansSub: "General chatbots answer from memory, and memory can be wrong. Kerja AI reads your file first, then re-checks every sentence before you see it.",
    ansSteps: [
      ["Read", "Case documents are broken down page by page, so every fact knows where it came from."],
      ["Match", `Your question is matched against ${P} articles, ${B} ruling summaries and your documents, not the model's memory.`],
      ["Check", "A second agent asks for the proof behind every sentence. Anything without a source is deleted."],
    ] as [string, string][],
    askQ: "Has my client's contract become permanent employment?",
    askA1: "The client kept working after the fixed-term contract ended without a written extension,",
    askA2: "so the relationship became permanent by operation of law.",

    ppK: "If you're the one laid off",
    ppH: "Rights not claimed on time expire.",
    ppSub: "Many workers lose money not because they aren't entitled, but because they didn't know the date. The navigator works out what you're owed and flags every deadline — free, no account.",
    ppStats: [["60% × 6", "months of JKP cash"], ["1 month", "JHT waiting period"], ["6 months", "free national health cover"], ["0%", "tax on severance up to Rp50m"]],
    ppSteps: [["Layoff day", "Get the letter & reference"], ["+7 workdays", "Deadline to object"], ["+1 month", "JHT can be withdrawn"], ["+6 months", "JKP & health cover deadline"]],
    ppCta: "Work out what I'm owed",

    maxim: "A claim without an article is just an opinion.",
    maximBy: "Kerja AI's working principle",


    secK: "What about confidentiality?",
    secH: "Your files never leave this device.",
    secSub: "Employment files hold someone's wages, address and work history. That's why Kerja AI has no server to store them on, by design.",
    secs: [
      ["Stored in your browser", "Cases, documents and chat history live in this device's IndexedDB. Clear the browser and it's gone."],
      ["No account", "No sign-up, no email, no tracking."],
      ["Your key", "Your API key goes straight to your chosen provider. We never see it."],
      ["Open code", "MIT licensed. Anyone can read, inspect and run it."],
    ],

    priceK: "What does it cost?",
    priceH: "Nothing. Here's why.",
    priceSub: "Kerja AI is an open tool, not a subscription business. Article search, the severance calculator and the after-layoff navigator run without an API key. For analysed answers you only pay tokens to the AI provider you pick — or nothing with local Ollama.",
    priceList: ["All core features", `${P} articles bundled, works offline`, "After-layoff navigator, no API key", "Multi-agent + citation checks", "Self-hostable"],
    priceBtn: "Start now",
    perMonth: "per month, unlimited cases.",

    faqK: "Still unsure?",
    faqH: "The questions we hear most.",
    faqs: [
      ["Is my case data safe?", "Documents are processed and stored in your browser. When you ask, only the relevant excerpts go to your chosen AI provider, never the whole file."],
      ["What if the AI is wrong?", "It can happen, which is exactly why every sentence must point to its source. Unsupported claims are dropped by the checking agent, and every citation opens. Legal judgement stays with you."],
      ["I was just laid off. Can I use this without a lawyer?", "Yes. The navigator and severance calculator work for anyone, no account needed. For disputes, still get help from a union, legal aid or a Disnaker mediator."],
      ["Do I need an API key?", "Not for article search, severance or the navigator. A key is only needed for model-analysed answers."],
      ["Does this replace a lawyer?", "No. It is a research and productivity tool. Verify with counsel and the official text of the regulations."],
    ],
    closeH: "Walk into mediation with the law in hand.",
    foot: "Employment-law research tool. Not legal advice.",
  },
};
