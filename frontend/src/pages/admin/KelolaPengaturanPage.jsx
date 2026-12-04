/** @format */

import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import ModalDialog from "@/components/ui/ModalDialog";
import IdentitasSekolahForm from "@/components/pengaturan/IdentitasSekolahForm";
import KontakFooterForm from "@/components/pengaturan/KontakFooterForm";
import PortalStatusPanel from "@/components/pengaturan/PortalStatusPanel";
import AdminAksesPanel from "@/components/pengaturan/AdminAksesPanel";
import AdminFormModal from "@/components/pengaturan/AdminFormModal";
import SesiAdminPanel from "@/components/pengaturan/SesiAdminPanel";
import BarSimpan from "@/components/pengaturan/BarSimpan";

import { adminUser } from "@/mocks/admin";
import { mockAdmin, mockPengaturan, mockSesi } from "@/mocks/adminPengaturan";
import {
  BAGIAN_PER_PERAN,
  FORMAT_FAVICON,
  FORMAT_LOGO,
  KATA_BAGIAN,
  ROLE_ADMIN,
} from "@/config/pengaturanAdmin";
import {
  adalahSuperAdmin,
  samaIsi,
  validasiAset,
  validasiPengaturan,
} from "@/utils/pengaturan";
import {
  getActiveAdmin,
  updateActiveAdminStorage,
} from "@/services/authService";
import { unggahGambar } from "@/services/upload.service";
import {
  ambilPengaturanLengkap,
  simpanPengaturanPortal,
  tambahAdmin,
  ubahAdmin,
  hapusAdminById,
  resetAdminPasswordById,
} from "@/services/pengaturan.service";

export default function KelolaPengaturanPage() {
  const { pencarian = "" } = useOutletContext() ?? {};
  const profilAktif = getActiveAdmin(adminUser);

  const peran = adalahSuperAdmin(profilAktif.peran) ? "superadmin" : "subadmin";
  const adalahSuper = peran === "superadmin";

  const [tersimpan, setTersimpan] = useState(mockPengaturan);
  const [draf, setDraf] = useState(mockPengaturan);
  const [error, setError] = useState({});
  const [admin, setAdmin] = useState(mockAdmin);
  const [infoSesiServer, setInfoSesiServer] = useState(mockSesi);
  const [modalAdmin, setModalAdmin] = useState(null);
  const [galatAdmin, setGalatAdmin] = useState("");
  const [akanDihapus, setAkanDihapus] = useState(null);
  const [akanResetSandi, setAkanResetSandi] = useState(null);
  const [sandiSementara, setSandiSementara] = useState(null);
  const [sedangResetSandi, setSedangResetSandi] = useState(false);
  const [konfirmasiPemeliharaan, setKonfirmasiPemeliharaan] = useState(false);
  const [notice, setNotice] = useState("");

  const akunSaya =
    admin.find((a) => String(a.id) === String(profilAktif.id)) ??
    admin.find((a) => a.role === peran) ??
    admin[0] ??
    mockAdmin[0] ?? {
      id: profilAktif.id ?? null,
      nama: profilAktif.nama || "Administrator",
      foto: profilAktif.foto || "",
      role: peran,
      aktif: true,
    };

  const sesi = {
    ...infoSesiServer,
    nama: akunSaya?.nama || profilAktif.nama,
    foto: akunSaya?.foto || profilAktif.foto || "",
    peran: ROLE_ADMIN.find((r) => r.kunci === peran)?.label ?? peran,
  };

  useEffect(() => {
    let aktif = true;
    ambilPengaturanLengkap()
      .then((res) => {
        if (!aktif) return;
        if (res.portal) {
          setTersimpan(res.portal);
          setDraf(res.portal);
        }
        if (res.sesi) {
          setInfoSesiServer((prev) => ({ ...prev, ...res.sesi }));
        }
        if (Array.isArray(res.admin) && res.admin.length > 0) {
          setAdmin(res.admin);
          const sayaDiDb = res.admin.find(
            (a) =>
              String(a.id) === String(profilAktif.id) ||
              (profilAktif?.email &&
                a.email?.toLowerCase() === profilAktif.email?.toLowerCase()),
          );
          if (sayaDiDb) {
            updateActiveAdminStorage({
              id: sayaDiDb.id,
              nama: sayaDiDb.nama,
              foto: sayaDiDb.foto || "",
            });
          }
        }
      })
      .catch(() => {
        // Gunakan fallback mock jika server belum merespons
      });
    return () => {
      aktif = false;
    };
  }, [profilAktif.email, profilAktif.id]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(t);
  }, [notice]);

  const berubah = !samaIsi(draf, tersimpan);
  const kata = pencarian.trim().toLowerCase();
  const bagian = BAGIAN_PER_PERAN[peran].filter(
    (b) => !kata || KATA_BAGIAN[b].includes(kata),
  );

  function ubah(kunci, nilai) {
    if (kunci === "maintenance" && !adalahSuper) return;
    if (kunci === "maintenance" && nilai)
      return setKonfirmasiPemeliharaan(true);
    setDraf((d) => ({ ...d, [kunci]: nilai }));
  }

  async function gantiAset(kunci, file) {
    const pesan = validasiAset(
      file,
      kunci === "logo" ? FORMAT_LOGO : FORMAT_FAVICON,
    );
    setError((e) => ({ ...e, [kunci]: pesan || undefined }));
    if (pesan) return;

    try {
      const url = await unggahGambar(file);
      setDraf((d) => ({ ...d, [kunci]: url, [`${kunci}Nama`]: file.name }));
    } catch (err) {
      setError((e) => ({
        ...e,
        [kunci]: err.message || "Gagal mengunggah berkas.",
      }));
    }
  }

  async function simpanPengaturan() {
    const hasil = validasiPengaturan(draf)

    console.log('HASIL VALIDASI:', hasil)

    setError(hasil)

    if (Object.keys(hasil).length)
      return setNotice('Periksa kembali isian yang ditandai merah.')

    try {
      const dataBaru = await simpanPengaturanPortal(draf)
      setTersimpan(dataBaru)
      setDraf(dataBaru)
      setNotice('Pengaturan berhasil disimpan dan diterapkan ke portal.')
    } catch (err) {
      setNotice(err.message || 'Gagal menyimpan pengaturan.')
    }
  }

  function batalkan() {
    setDraf(tersimpan);
    setError({});
  }

  async function simpanAdmin(data, sandi) {
    if (!adalahSuper) return;
    const daftarBaru = data.id
      ? admin.map((a) =>
          String(a.id) === String(data.id) ? { ...a, ...data } : a,
        )
      : [...admin, { ...data, id: Date.now() }];

    if (!daftarBaru.some((a) => a.role === "superadmin" && a.aktif)) {
      return setGalatAdmin("Harus ada minimal satu Super Admin yang aktif.");
    }

    try {
      if (data.id) {
        const updated = await ubahAdmin(data.id, { ...data, sandi });
        setAdmin((prev) =>
          prev.map((a) => (String(a.id) === String(data.id) ? updated : a)),
        );
        setNotice("Data admin diperbarui.");

        if (String(updated.id) === String(akunSaya?.id)) {
          updateActiveAdminStorage({
            nama: updated.nama,
            foto: updated.foto || "",
          });
        }
      } else {
        const created = await tambahAdmin({ ...data, sandi });
        setAdmin((prev) => [...prev, created]);
        setNotice("Akun admin baru dibuat.");
      }
      setModalAdmin(null);
      setGalatAdmin("");
    } catch (err) {
      setGalatAdmin(err.message || "Gagal menyimpan data admin.");
    }
  }

  async function konfirmasiHapus() {
    if (!adalahSuper || !akanDihapus) return;
    try {
      await hapusAdminById(akanDihapus.id);
      setAdmin((d) => d.filter((a) => String(a.id) !== String(akanDihapus.id)));
      setAkanDihapus(null);
      setNotice("Akun admin dihapus.");
    } catch (err) {
      setNotice(err.message || "Gagal menghapus akun admin.");
      setAkanDihapus(null);
    }
  }

  async function konfirmasiResetSandi() {
    if (!adalahSuper || !akanResetSandi || sedangResetSandi) return;
    setSedangResetSandi(true);
    try {
      const { temporaryPassword } = await resetAdminPasswordById(
        akanResetSandi.id,
      );
      setSandiSementara({
        nama: akanResetSandi.nama,
        nilai: temporaryPassword,
      });
      setAkanResetSandi(null);
      setNotice("Sandi sementara dibuat. Sampaikan langsung kepada Admin.");
    } catch (err) {
      setNotice(err.message || "Gagal mereset sandi admin.");
      setAkanResetSandi(null);
    } finally {
      setSedangResetSandi(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      {notice && (
        <p
          role="status"
          className="rounded-xl bg-secondary-container/60 px-4 py-3 text-sm font-medium text-secondary-dark"
        >
          {notice}
        </p>
      )}

      {bagian.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border-muted bg-surface-white p-10 text-center text-text-muted">
          Tidak ada pengaturan yang cocok dengan “{pencarian}”.
        </p>
      )}

      {bagian.includes("identitas") && (
        <IdentitasSekolahForm
          nilai={draf}
          error={error}
          onUbah={ubah}
          onGantiAset={gantiAset}
        />
      )}
      {bagian.includes("kontak") && (
        <KontakFooterForm nilai={draf} error={error} onUbah={ubah} />
      )}

      {/* Khusus Super Admin */}
      {adalahSuper && bagian.includes("portal") && (
        <PortalStatusPanel nilai={draf} error={error} onUbah={ubah} />
      )}
      {adalahSuper && bagian.includes("akses") && (
        <AdminAksesPanel
          daftar={admin}
          idSaya={akunSaya?.id ?? profilAktif?.id ?? null}
          onTambah={() => {
            setGalatAdmin("");
            setModalAdmin({ item: null });
          }}
          onEdit={(item) => {
            setGalatAdmin("");
            setModalAdmin({ item });
          }}
          onHapus={setAkanDihapus}
          onResetSandi={setAkanResetSandi}
        />
      )}

      {/* Khusus Sub Admin */}
      {!adalahSuper && bagian.includes("sesi") && (
        <SesiAdminPanel sesi={sesi} />
      )}

      <BarSimpan
        berubah={berubah}
        onBatal={batalkan}
        onSimpan={simpanPengaturan}
      />

      {adalahSuper && modalAdmin && (
        <AdminFormModal
          admin={modalAdmin.item}
          saya={String(modalAdmin.item?.id) === String(akunSaya?.id ?? profilAktif?.id ?? "")}
          galat={galatAdmin}
          onSimpan={simpanAdmin}
          onTutup={() => setModalAdmin(null)}
        />
      )}

      {adalahSuper && akanDihapus && (
        <ConfirmDialog
          judul="Hapus akun admin ini?"
          pesan={`Akun “${akanDihapus.nama}” akan dihapus dan tidak bisa login lagi. Untuk sementara, pertimbangkan menonaktifkan akun saja.`}
          onKonfirmasi={konfirmasiHapus}
          onBatal={() => setAkanDihapus(null)}
        />
      )}

      {adalahSuper && akanResetSandi && (
        <ConfirmDialog
          judul="Reset sandi Admin ini?"
          pesan={`Sandi lama ${akanResetSandi.nama} langsung tidak berlaku. Sandi sementara hanya ditampilkan satu kali setelah reset.`}
          labelKonfirmasi="Reset Sandi"
          labelMemproses="Mereset..."
          ikon="key"
          sedangMemproses={sedangResetSandi}
          onKonfirmasi={konfirmasiResetSandi}
          onBatal={() => setAkanResetSandi(null)}
        />
      )}

      {adalahSuper && sandiSementara && (
        <ModalDialog
          judul="Sandi sementara Admin"
          onTutup={() => setSandiSementara(null)}
          footer={
            <button
              type="button"
              onClick={() => setSandiSementara(null)}
              className="rounded-full bg-cta-gold px-5 py-2 text-sm font-bold text-primary hover:brightness-95"
            >
              Saya Sudah Menyalin
            </button>
          }
        >
          <p className="text-sm text-on-surface">
            Sampaikan sandi ini secara langsung kepada{" "}
            <strong>{sandiSementara.nama}</strong>. Admin wajib membuat sandi
            baru saat login berikutnya.
          </p>
          <p
            role="status"
            className="mt-4 select-all rounded-lg border border-border-muted bg-surface-light p-4 text-center font-mono text-lg font-bold tracking-widest text-primary"
          >
            {sandiSementara.nilai}
          </p>
          <p className="mt-3 text-xs text-text-muted">
            Sandi ini hanya ditampilkan sekali. Tutup dialog untuk
            menghilangkannya.
          </p>
        </ModalDialog>
      )}

      {adalahSuper && konfirmasiPemeliharaan && (
        <ConfirmDialog
          judul="Aktifkan Mode Pemeliharaan?"
          pesan="Setelah Anda menyimpan, seluruh halaman publik akan diganti halaman pemberitahuan pemeliharaan. Akses CMS Admin tetap dapat dibuka."
          labelKonfirmasi="Aktifkan"
          ikon="build"
          onKonfirmasi={() => {
            setDraf((d) => ({ ...d, maintenance: true }));
            setKonfirmasiPemeliharaan(false);
          }}
          onBatal={() => setKonfirmasiPemeliharaan(false)}
        />
      )}
    </div>
  );
}
