import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import KelolaPengaturanPage from "./KelolaPengaturanPage";

vi.mock("@/mocks/adminPengaturan", () => ({
  mockAdmin: [],
  mockPengaturan: {},
  mockSesi: { aktif: true },
}));

vi.mock("@/services/authService", () => ({
  getActiveAdmin: () => ({
    id: null,
    nama: "Admin Test",
    foto: "",
    peran: "Super Admin",
    email: "admin@example.test",
  }),
  updateActiveAdminStorage: vi.fn(),
}));

vi.mock("@/services/pengaturan.service", () => ({
  ambilPengaturanLengkap: vi.fn(),
  simpanPengaturanPortal: vi.fn(),
  tambahAdmin: vi.fn(),
  ubahAdmin: vi.fn(),
  hapusAdminById: vi.fn(),
  resetAdminPasswordById: vi.fn(),
}));

import { ambilPengaturanLengkap } from "@/services/pengaturan.service";

describe("Admin · Pengaturan", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ambilPengaturanLengkap.mockResolvedValue({ admin: [] });
  });

  it("tetap menampilkan pengaturan saat daftar admin kosong", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/pengaturan"]}>
        <Routes>
          <Route path="*" element={<KelolaPengaturanPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByText("Manajemen Admin & Hak Akses"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tambah Admin Baru" }),
    ).toBeInTheDocument();
  });
});
