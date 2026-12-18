export type Lang = "id" | "en";

export type CaseStatus = "draft" | "aktif" | "sidang" | "selesai";
export type CaseRole = "pekerja" | "pengusaha" | "hr" | "advokat";

export interface Case {
  id: string;
  title: string;
  number: string;
  forum: "phi" | "bipartit" | "mediasi" | "internal";
  role: CaseRole;
  company: string;
  worker: string;
  position: string;
  status: CaseStatus;
  summary: string;
  createdAt: number;
  updatedAt: number;
  archived?: boolean;
}

export interface DocPage {
  n: number;
  text: string;
}

export interface Doc {
  id: string;
  caseId: string;
  name: string;
  kind: string;
  size: number;
  pages: DocPage[];
  text: string;
  createdAt: number;
}

export interface Cite {
  id: string;
  citation: string;
  reg: string;
  pasal: string;
  quote: string;
}

export interface ChatMsg {
  id: string;
  caseId: string;
  role: "user" | "assistant";
  content: string;
  citations: Cite[];
  createdAt: number;
  meta?: {
    model?: string;
    stages?: string[];
    dropped?: number;
    mode?: "ai" | "retrieval";
    tokens?: number;
  };
}

export interface TimelineEvent {
  id: string;
  caseId: string;
  date: string;
  title: string;
  detail: string;
  source: string;
  weight: "kunci" | "pendukung" | "latar";
}

export interface Draft {
  id: string;
  caseId: string;
  kind: string;
  title: string;
  body: string;
  createdAt: number;
}

export interface Settings {
  theme: "light" | "dark";
  lang: Lang;
  provider: string;
  baseUrl: string;
  model: string;
  apiKey: string;
  temperature: number;
  verify: boolean;
  topK: number;
}

export interface ProviderPreset {
  id: string;
  label: string;
  baseUrl: string;
  models: string[];
  keyUrl?: string;
  note?: string;
  free?: boolean;
}

export interface BipartitMeeting {
  id: string;
  date: string;
  place: string;
  attendees: string;
  usulanPekerja: string;
  usulanPengusaha: string;
  hasil: string;
}

export interface Bipartit {
  caseId: string;
  /** Nama lengkap dan alamat pihak pekerja (UU 2/2004 Pasal 6 ayat (2) huruf a). */
  pihakPekerja: string;
  pihakPengusaha: string;
  /** Pokok masalah atau alasan perselisihan (huruf c). */
  pokok: string;
  status: "berjalan" | "sepakat" | "gagal" | "ditolak";
  meetings: BipartitMeeting[];
  updatedAt: number;
}

export interface MediasiSidang {
  id: string;
  date: string;
  catatan: string;
}

export interface Mediasi {
  caseId: string;
  /** Pencatatan perselisihan ke instansi ketenagakerjaan (UU 2/2004 Pasal 4 ayat (1)). */
  instansi: string;
  nomor: string;
  tanggalCatat: string;
  /** Tanggal pelimpahan ke mediator (Pasal 4 ayat (4)); awal hitungan Pasal 10 dan 15. */
  tanggalPelimpahan: string;
  mediator: string;
  sidang: MediasiSidang[];
  /** Tanggal anjuran tertulis diterima (Pasal 13 ayat (2) huruf b–c). */
  anjuranDiterima: string;
  anjuranIsi: string;
  jawaban: "belum" | "setuju" | "tolak";
  tanggalJawaban: string;
  status: "berjalan" | "sepakat" | "anjuran-setuju" | "anjuran-tolak";
  updatedAt: number;
}

export type PhiAgenda = "gugatan" | "jawaban" | "replik" | "duplik" | "bukti" | "saksi" | "kesimpulan" | "putusan" | "lainnya";

export interface PhiSidang {
  id: string;
  date: string;
  agenda: PhiAgenda;
  catatan: string;
  /** Dokumen transkrip (Doc.id) dari halaman Rekaman, bila ada. */
  transkripDocId: string;
}

export interface Phi {
  caseId: string;
  pengadilan: string;
  nomorPerkara: string;
  tanggalGugatan: string;
  /** Penetapan majelis hakim; awal hitungan sidang pertama (UU 2/2004 Pasal 89 ayat (1)). */
  tanggalPenetapanMajelis: string;
  majelis: string;
  sidang: PhiSidang[];
  tanggalPutusan: string;
  /** Hadir saat putusan dibacakan; menentukan awal hitungan kasasi (Pasal 110). */
  hadirPutusan: boolean;
  tanggalPemberitahuan: string;
  amar: string;
  status: "berjalan" | "putus" | "kasasi" | "inkracht";
  updatedAt: number;
}

export type BuktiStatus = "ada" | "perlu-salinan" | "sengketa";

/** Hak atau dalil yang dibuktikan; baris pada matriks bukti. */
export interface Klaim {
  id: string;
  label: string;
}

export interface Bukti {
  id: string;
  /** P = penggugat/pekerja, T = tergugat/pengusaha. Kode tampil sebagai P-1, T-2, dst. */
  pihak: "P" | "T";
  nomor: number;
  jenis: string;
  uraian: string;
  asal: string;
  /** Dokumen perkara (Doc.id) yang memuat bukti ini, bila ada. */
  docId: string;
  halaman: string;
  status: BuktiStatus;
  /** Klaim.id yang didukung. */
  klaim: string[];
}

export interface Pembuktian {
  caseId: string;
  klaim: Klaim[];
  bukti: Bukti[];
  updatedAt: number;
}

export type ChecklistTahap = "phk" | "bipartit" | "mediasi" | "phi";

export interface ChecklistItem {
  id: string;
  tahap: ChecklistTahap;
  label: string;
  /** Dasar hukum terverifikasi dari korpus; kosong untuk langkah praktis. */
  basis: string;
  pic: string;
  /** Tenggat manual (YYYY-MM-DD); bila kosong, tenggat otomatis dari modul tahap dipakai bila ada. */
  tenggat: string;
  done: boolean;
  custom?: boolean;
}

export interface Checklist {
  caseId: string;
  items: ChecklistItem[];
  updatedAt: number;
}

export interface PbButir {
  id: string;
  uraian: string;
  /** Nominal rupiah; 0 bila butir bukan pembayaran. */
  nominal: number;
}

export interface PerjanjianBersama {
  caseId: string;
  /** Forum tercapainya kesepakatan: bipartit (Pasal 7) atau mediasi, disaksikan mediator (Pasal 13 ayat (1)). */
  forum: "bipartit" | "mediasi";
  tempat: string;
  tanggal: string;
  pihakPekerja: string;
  pihakPengusaha: string;
  mediator: string;
  pokok: string;
  butir: PbButir[];
  tanggalBayar: string;
  caraBayar: string;
  /** PHI pada PN di wilayah para pihak mengadakan PB (Pasal 7 ayat (3)). */
  pengadilan: string;
  updatedAt: number;
}
