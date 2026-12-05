import { CORPUS_META } from "../lib/corpus";

/* ============================================================================
   Landing copy, bilingual.
   Direct-response voice: talk to one reader in the second person, open with a
   concrete scene, make specific claims with the reason behind them, answer
   objections as questions, and leave the reader with short rules they can
   remember. No hype, no superlatives we cannot back up.
   ========================================================================== */

const N = CORPUS_META.articles;

export const COPY = {
  id: {
    nav: ["Bayangkan", "Fitur", "Pasca-PHK", "Cara kerja", "FAQ"],
    open: "Buka aplikasi",
    eyebrow: "Asisten hukum ketenagakerjaan · gratis & open source",
    slot: [[`${N} pasal`, "siap dikutip"], ["7 hari kerja", "untuk menolak PHK"], ["6 bulan", "batas klaim JKP"], ["Rp0", "biaya langganan"]],
    h1: "Temukan pasal yang menguatkan posisi Anda — sebelum tenggatnya lewat.",
    lede: `Unggah berkasnya malam ini. Kerja AI membaca setiap halaman, mencocokkannya dengan ${N} pasal UU Ketenagakerjaan, klaster ketenagakerjaan UU Cipta Kerja, dan PP 35/2021, lalu menjawab pertanyaan Anda dengan sitasi yang bisa Anda buka satu per satu. Besok pagi, Anda masuk ruang mediasi dengan pasal di tangan, bukan dugaan.`,
    cta: "Lihat apa yang bisa dikerjakan",
    cta2: "Coba sekarang, gratis",
    inbox: "Berkas masuk",

    imgK: "Bayangkan ini…",
    imgH: "Tiga situasi yang mungkin pernah Anda alami.",
    imgs: [
      ["Misalnya…", "Mediasi tinggal tiga hari lagi. Di meja Anda ada PKWT empat tahun, dua surat perpanjangan, dan satu surat PHK. Anda curiga kontrak klien sudah lama berubah jadi karyawan tetap, tapi belum sempat menelusuri pasalnya.", "Unggah ketiganya. Dalam beberapa menit Anda mendapat jawaban yang menunjuk halaman kontrak dan pasal yang mengaturnya."],
      ["Atau begini…", "Perusahaan menawarkan Rp25 juta dan minta tanda tangan hari Jumat. Kedengarannya lumayan. Tapi berapa sebenarnya hak klien menurut aturan?", "Masukkan upah, masa kerja, dan alasan PHK. Kalkulator menghitung UP, UPMK, dan penggantian hak, menyebut pasalnya, dan menunjukkan selisihnya dengan tawaran."],
      ["Atau katakanlah…", "Anda sendiri yang baru di-PHK. Ada JKP, JHT, BPJS Kesehatan, dan pajak pesangon, dan masing-masing punya tenggat sendiri. Satu saja terlewat, uangnya hangus.", "Buka navigator pasca-PHK. Semua hak, nominal, dan tanggal penting tersusun di satu layar, tanpa akun dan tanpa API key."],
    ] as [string, string, string][],

    featK: "Fitur",
    featH: "Delapan alat, satu tujuan: hak yang bisa dibuktikan.",
    featSub: "Setiap alat lahir dari pertanyaan yang muncul berulang kali dalam perkara ketenagakerjaan. Klik salah satu untuk melihat contohnya.",
    chapters: [
      ["Baca semua berkas", "Unggah PKWT, surat PHK, SP, atau slip gaji. Teks diekstrak di browser, halaman per halaman, sehingga setiap jawaban bisa ditelusuri balik ke sumbernya.", ["PKWT_2022.pdf · 6 hal.", "Surat_PHK.pdf · 2 hal.", "Slip_Gaji_Mei.pdf · 1 hal.", "✓ 9 halaman siap dianalisis"]],
      ["Susun faktanya", "Siapa melakukan apa, kapan, dan menurut dokumen mana. Berkas diurai berlapis sampai menjadi fakta yang bisa Anda pakai.", ["Fakta — surat PHK diterima 3 Nov", "Fakta — tidak ada surat pemberitahuan", "Sumber — Surat_PHK.pdf hal. 1"]],
      ["Tanyakan apa saja", "Ajukan pertanyaan dengan bahasa sehari-hari. Satu agen menyusun jawaban, agen kedua memeriksanya terhadap dokumen dan pasal.", ["› Apakah PKWT ini sah?", "Disusun · diperiksa · dirapikan", "✓ 2 sitasi terverifikasi"]],
      ["Buka pasal aslinya", "Setiap kalimat punya chip sitasi. Klik, dan teks pasalnya terbuka utuh. Bukan ringkasan, bukan parafrase.", ["[S1] PP 35/2021 Pasal 8", "[S2] UU 13/2003 Pasal 59 ayat (7)", "[S3] Putusan PHI · 2023"]],
      ["Hitung pesangon", "UP, UPMK, penggantian hak, dan uang pisah, disesuaikan dengan alasan PHK. Setiap angka menyebut pasal dasarnya.", ["UP   5 bln × 1,0  Rp28.000.000", "UPMK 2 bln       Rp11.200.000", "Total            Rp39.200.000"]],
      ["Navigator pasca-PHK", "JKP 60% upah selama 6 bulan, pencairan JHT, pajak pesangon, BPJS Kesehatan, dan berapa lama tabungan Anda bertahan.", ["JKP    Rp3.000.000 / bln", "JHT    cair 1 bln setelah PHK", "Batas klaim JKP · 182 hari lagi"]],
      ["Draf surat", "Surat penolakan PHK, undangan bipartit, somasi, sampai gugatan PHI. Templat yang rapi, dibantu model, tetap Anda yang memutuskan.", ["Surat penolakan PHK", "Undangan perundingan bipartit", "Gugatan PHI — draf 1"]],
      ["Siapkan saksi", "Dari keterangan tertulis, Kerja AI memilah mana yang menguatkan, mana yang bisa dimanfaatkan, dan mana yang sebaiknya tidak dibuka.", ["● Menguatkan posisi", "● Celah keterangan lawan", "● Sebaiknya tidak ditanyakan"]],
    ] as [string, string, string[]][],

    lyK: "Tapi apa bedanya dengan chatbot biasa?",
    lyH: "Chatbot menebak. Kerja AI membaca dulu, baru menjawab.",
    lySub: "Chatbot umum menjawab dari ingatannya, dan ingatan itu bisa salah. Kerja AI mengurai berkas Anda lapis demi lapis, dari halaman mentah sampai kesimpulan, dan setiap fakta menyimpan jejak ke halaman tempat ia ditemukan.",
    layers: [["5", "Kesimpulan"], ["4", "Fakta"], ["3", "Pengetahuan"], ["2", "Teks"], ["1", "Berkas"]],

    askK: "Satu aturan yang tidak kami tawar",
    askH: "Tanpa sumber, tanpa jawaban.",
    askSub: "Agen pertama menulis. Agen kedua bertanya untuk setiap kalimat: mana buktinya? Kalimat yang tidak bisa menunjuk pasal atau halaman dokumen dihapus sebelum sampai ke Anda.",
    askQ: "Apakah kontrak klien sudah berubah jadi karyawan tetap?",
    askA1: "Klien tetap bekerja setelah PKWT berakhir tanpa perpanjangan tertulis,",
    askA2: "sehingga hubungan kerjanya demi hukum menjadi PKWTT.",
    proposals: ["Disusun", "Diperiksa", "Dirapikan"],
    verified: "Bersumber",

    ppK: "Kalau Anda sendiri yang di-PHK",
    ppH: "Hak yang tidak diklaim tepat waktu akan hangus.",
    ppSub: "Banyak pekerja kehilangan uang bukan karena tidak berhak, tapi karena tidak tahu tanggalnya. Navigator pasca-PHK menghitung hak Anda dan mengingatkan setiap tenggat, gratis, tanpa akun.",
    ppStats: [["60% × 6", "bulan uang tunai JKP"], ["1 bulan", "masa tunggu JHT"], ["6 bulan", "BPJS Kesehatan tanpa iuran"], ["0%", "pajak pesangon s.d. Rp50 juta"]],
    ppSteps: [["Hari PHK", "Minta surat PHK & paklaring"], ["+7 hari kerja", "Batas surat penolakan"], ["+1 bulan", "JHT bisa dicairkan"], ["+6 bulan", "Batas klaim JKP & BPJS Kes"]],
    ppCta: "Hitung hak saya sekarang",

    proofA: "Klaim tanpa pasal hanyalah opini. Kerja AI hanya memberi jawaban yang",
    proofB: "bisa dibuktikan.",

    howK: "Cara kerja",
    howH: "Tiga langkah. Tanpa pelatihan.",
    howSub: "Kalau Anda bisa melampirkan file ke email, Anda bisa memakai Kerja AI.",
    steps: [
      ["Langkah 1", "Seret berkasnya ke layar.", "PDF kontrak, surat PHK, atau slip gaji. Teks diekstrak di browser Anda, tidak ada yang dikirim ke server kami."],
      ["Langkah 2", "Periksa jenis dokumennya.", "Kerja AI menebak apakah itu PKWT, SP, atau surat PHK. Anda cukup membenarkan atau mengoreksi."],
      ["Langkah 3", "Tanyakan, hitung, atau susun surat.", "Setiap jawaban membawa sitasi yang membuka pasal aslinya. Anda tetap yang memutuskan."],
    ],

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
    priceList: ["Semua fitur inti", `${N} pasal dibundel, bisa dipakai offline`, "Navigator pasca-PHK tanpa API key", "Multi-agen + verifikasi sitasi", "Bisa di-deploy sendiri"],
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
    nav: ["Imagine", "Features", "After a layoff", "How it works", "FAQ"],
    open: "Open app",
    eyebrow: "Indonesian employment-law assistant · free & open source",
    slot: [[`${N} articles`, "ready to cite"], ["7 workdays", "to object to a layoff"], ["6 months", "to claim JKP"], ["Rp0", "subscription"]],
    h1: "Find the article that strengthens your position — before the deadline passes.",
    lede: `Upload the file tonight. Kerja AI reads every page, matches it against ${N} articles of the Manpower Law, the labour cluster of the Job Creation Law and PP 35/2021, and answers your questions with citations you can open one by one. Tomorrow morning you walk into mediation with the law in hand, not a hunch.`,
    cta: "See what it can do",
    cta2: "Try it now, free",
    inbox: "Files in",

    imgK: "Imagine this…",
    imgH: "Three situations you may already know.",
    imgs: [
      ["For example…", "Mediation is three days away. On your desk: a four-year fixed-term contract, two extension letters and a termination letter. You suspect the contract became permanent employment long ago, but haven't had time to trace the law.", "Upload all three. Within minutes you get an answer that points to the contract page and the article that governs it."],
      ["Or how about this…", "The company offers Rp25 million and wants a signature by Friday. It sounds decent. But what is the client actually owed under the rules?", "Enter wage, tenure and termination reason. The calculator works out severance and entitlements, cites each article, and shows the gap against the offer."],
      ["Or let's say…", "You are the one who was just laid off. JKP, JHT, health cover, severance tax: each has its own deadline. Miss one and the money is gone.", "Open the after-layoff navigator. Every entitlement, amount and date sits on one screen, with no account and no API key."],
    ] as [string, string, string][],

    featK: "Features",
    featH: "Eight tools, one goal: rights you can prove.",
    featSub: "Each tool answers a question that comes up again and again in employment cases. Click one to see an example.",
    chapters: [
      ["Read every file", "Upload contracts, termination letters, warnings or payslips. Text is extracted in your browser, page by page, so every answer traces back to its source.", ["PKWT_2022.pdf · 6 pp.", "Termination.pdf · 2 pp.", "Payslip_May.pdf · 1 p.", "✓ 9 pages ready"]],
      ["Assemble the facts", "Who did what, when, and according to which document. Files are broken down layer by layer into facts you can use.", ["Fact — letter received 3 Nov", "Fact — no prior notice given", "Source — Termination.pdf p. 1"]],
      ["Ask anything", "Ask in plain language. One agent drafts the answer, a second checks it against your documents and the law.", ["› Is this contract valid?", "Drafted · checked · tidied", "✓ 2 verified citations"]],
      ["Open the original article", "Every sentence has a citation chip. Click it and the full article opens. Not a summary, not a paraphrase.", ["[S1] PP 35/2021 Art. 8", "[S2] Law 13/2003 Art. 59(7)", "[S3] PHI ruling · 2023"]],
      ["Compute severance", "Severance, long-service pay, entitlements and separation pay, adjusted for the termination reason. Each figure cites its article.", ["UP   5 mo × 1.0  Rp28,000,000", "UPMK 2 mo        Rp11,200,000", "Total            Rp39,200,000"]],
      ["After-layoff navigator", "JKP at 60% of wages for 6 months, JHT withdrawal, severance tax, health cover, and how long your savings last.", ["JKP   Rp3,000,000 / mo", "JHT   payable 1 mo after layoff", "JKP claim deadline · 182 days"]],
      ["Draft letters", "Layoff objections, bipartite invitations, demand letters, PHI claims. Clean templates with model help, and you stay in charge.", ["Layoff objection letter", "Bipartite invitation", "PHI claim — draft 1"]],
      ["Prepare witnesses", "From written statements, Kerja AI sorts what helps, what you can use, and what is better left alone.", ["● Supports our position", "● Gaps in their account", "● Better not asked"]],
    ] as [string, string, string[]][],

    lyK: "But how is this different from a chatbot?",
    lyH: "A chatbot guesses. Kerja AI reads first, then answers.",
    lySub: "General chatbots answer from memory, and memory can be wrong. Kerja AI breaks your file down layer by layer, from raw page to conclusion, and every fact keeps a trail to the page it came from.",
    layers: [["5", "Conclusion"], ["4", "Facts"], ["3", "Knowledge"], ["2", "Text"], ["1", "File"]],

    askK: "One rule we never bend",
    askH: "No source, no answer.",
    askSub: "The first agent writes. The second asks of every sentence: where's the proof? Sentences that can't point to an article or a document page are deleted before you see them.",
    askQ: "Has my client's contract become permanent employment?",
    askA1: "The client kept working after the fixed-term contract ended without a written extension,",
    askA2: "so the relationship became permanent by operation of law.",
    proposals: ["Drafted", "Checked", "Tidied"],
    verified: "Sourced",

    ppK: "If you're the one laid off",
    ppH: "Rights not claimed on time expire.",
    ppSub: "Many workers lose money not because they aren't entitled, but because they didn't know the date. The navigator works out what you're owed and flags every deadline — free, no account.",
    ppStats: [["60% × 6", "months of JKP cash"], ["1 month", "JHT waiting period"], ["6 months", "free national health cover"], ["0%", "tax on severance up to Rp50m"]],
    ppSteps: [["Layoff day", "Get the letter & reference"], ["+7 workdays", "Deadline to object"], ["+1 month", "JHT can be withdrawn"], ["+6 months", "JKP & health cover deadline"]],
    ppCta: "Work out what I'm owed",

    proofA: "A claim without an article is just an opinion. Kerja AI only gives answers you can",
    proofB: "prove.",

    howK: "How it works",
    howH: "Three steps. No training.",
    howSub: "If you can attach a file to an email, you can use Kerja AI.",
    steps: [
      ["Step 1", "Drag the files onto the screen.", "Contract, termination letter or payslip PDFs. Text is extracted in your browser; nothing goes to our servers."],
      ["Step 2", "Check the document types.", "Kerja AI guesses whether it's a contract, a warning or a termination letter. You confirm or correct."],
      ["Step 3", "Ask, compute, or draft.", "Every answer carries citations that open the original article. You stay in charge."],
    ],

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
    priceList: ["All core features", `${N} articles bundled, works offline`, "After-layoff navigator, no API key", "Multi-agent + citation checks", "Self-hostable"],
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
