import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const pdfMock = vi.hoisted(() => ({
  save: vi.fn(),
  addPage: vi.fn(),
  setProperties: vi.fn(),
  setFont: vi.fn(),
  setFontSize: vi.fn(),
  text: vi.fn(),
  getTextWidth: vi.fn((text: string) => text.length),
  splitTextToSize: vi.fn((text: string) => [text]),
  rect: vi.fn(),
  line: vi.fn(),
}));

vi.mock("jspdf", () => ({
  jsPDF: class MockJsPDF {
    setProperties = pdfMock.setProperties;
    setFont = pdfMock.setFont;
    setFontSize = pdfMock.setFontSize;
    text = pdfMock.text;
    getTextWidth = pdfMock.getTextWidth;
    splitTextToSize = pdfMock.splitTextToSize;
    rect = pdfMock.rect;
    line = pdfMock.line;
    addPage = pdfMock.addPage;
    save = pdfMock.save;
  },
}));

import AttendanceExport, {
  type AttendanceExportPerson,
} from "./AttendanceExport";

const people: AttendanceExportPerson[] = [
  {
    id: "host-a",
    first_name: "Ana",
    last_name: "Perez",
    person_type: "leader",
    invited_by_id: null,
    attendance_count: 3,
  },
  {
    id: "host-b",
    first_name: "Luis",
    last_name: "Mora",
    person_type: "member",
    invited_by_id: null,
    attendance_count: 2,
  },
  {
    id: "invite-a",
    first_name: "Carlos",
    last_name: "Diaz",
    person_type: "visitor",
    invited_by_id: "host-a",
    attendance_count: 0,
  },
  {
    id: "invite-b",
    first_name: "Diana",
    last_name: "Rojas",
    person_type: "visitor",
    invited_by_id: "host-a",
    attendance_count: 1,
  },
];

async function readCsv(createObjectURL: ReturnType<typeof vi.fn>) {
  const blob = createObjectURL.mock.calls.at(-1)?.[0] as Blob;
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

describe("AttendanceExport", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.setAttribute("open", "");
      },
    });
    Object.defineProperty(HTMLDialogElement.prototype, "close", {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.removeAttribute("open");
      },
    });
  });

  it("does not render export controls without export permission", () => {
    render(<AttendanceExport people={people} canExport={false} />);

    expect(screen.queryByRole("button", { name: "Exportar Asistencia..." })).not.toBeInTheDocument();
  });

  it("exports the detailed people CSV with the requested columns", async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn().mockReturnValue("blob:people");
    const revokeObjectURL = vi.fn();
    const clickLink = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    vi.stubGlobal("URL", class extends URL {
      static createObjectURL = createObjectURL;
      static revokeObjectURL = revokeObjectURL;
    });

    try {
      render(
        <AttendanceExport
          people={[{
            id: "person-1",
            first_name: "Ana",
            last_name: "Perez",
            home_phone: "0212-5555555",
            email: "ana@example.com",
            birth_date: "1990-04-10",
            person_type: "member",
            cell_phone: "0414-1234567",
            first_visit_date: "2026-01-10",
            baptized_at: "2026-06-20",
            notes: "=SUM(A1:A2)",
            attendance_count: 2,
          }]}
          canExport
        />,
      );

      await user.click(screen.getByRole("button", { name: "Exportar a CSV" }));

      const csv = await readCsv(createObjectURL);
      expect(csv).toContain('"Nombres","Apellidos","Teléfono local","Correo","Fecha de nacimiento","Tipo de persona","Teléfono celular","Fecha de 1era Visita","Bautizado el","Notas"');
      expect(csv).toContain('"Ana","Perez","0212-5555555","ana@example.com","1990-04-10","member","0414-1234567","2026-01-10","2026-06-20","\'=SUM(A1:A2)"');
      expect(clickLink).toHaveBeenCalledOnce();
      expect(revokeObjectURL).toHaveBeenCalledWith("blob:people");
    } finally {
      clickLink.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it("exports CSV rows safely with dates and person type codes", async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn().mockReturnValue("blob:attendance");
    const revokeObjectURL = vi.fn();
    const clickLink = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    vi.stubGlobal("URL", class extends URL {
      static createObjectURL = createObjectURL;
      static revokeObjectURL = revokeObjectURL;
    });

    try {
      render(
        <AttendanceExport
          people={[...people, {
            id: "special",
            first_name: 'Ana, "A"',
            last_name: "Perez",
            person_type: "visitor",
            attendance_count: 1,
          }]}
          attendanceDates={["2026-01-10", "2026-01-17"]}
          attendanceLogs={[
            { person_id: "special", created_at: "2026-01-10" },
          ]}
          canExport
        />,
      );

      await user.click(screen.getByRole("button", { name: "Exportar Asistencia..." }));
      await user.click(screen.getByRole("checkbox", { name: "Incluir personas con 0 asistencias" }));
      await user.click(screen.getByRole("button", { name: "Exportar" }));

      const csv = await readCsv(createObjectURL);
      expect(csv).toContain('"Ana, ""A"" Perez","V","0","1","X",""');
      expect(csv).toContain('"Ana Perez","L","2","3","",""');
      expect(csv).not.toMatch(/^[^"]*=SUM/);
      expect(clickLink).toHaveBeenCalledOnce();
      expect(revokeObjectURL).toHaveBeenCalledWith("blob:attendance");
    } finally {
      clickLink.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it("filters zero-attendance people by default", async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn().mockReturnValue("blob:attendance");
    vi.stubGlobal("URL", class extends URL {
      static createObjectURL = createObjectURL;
      static revokeObjectURL = vi.fn();
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    try {
      render(<AttendanceExport people={people} canExport />);
      await user.click(screen.getByRole("button", { name: "Exportar Asistencia..." }));
      await user.click(screen.getByRole("button", { name: "Exportar" }));

      const csv = await readCsv(createObjectURL);
      expect(csv).not.toContain("Carlos Diaz");
      expect(csv).toContain("Diana Rojas");
      expect(csv).toContain("Luis Mora");
      expect(csv).toContain("Ana Perez");
    } finally {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    }
  });

  it("shows only people with invitations and sorts by invitation count", async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn().mockReturnValue("blob:attendance");
    vi.stubGlobal("URL", class extends URL {
      static createObjectURL = createObjectURL;
      static revokeObjectURL = vi.fn();
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    try {
      render(<AttendanceExport people={people} canExport />);
      await user.click(screen.getByRole("button", { name: "Exportar Asistencia..." }));
      await user.selectOptions(screen.getByRole("combobox", { name: "Ordenar por" }), "invited");
      await user.click(screen.getByRole("checkbox", { name: "Mostrar solo personas con invitaciones" }));
      await user.click(screen.getByRole("button", { name: "Exportar" }));

      const csv = await readCsv(createObjectURL);
      const lines = csv.split("\r\n");
      expect(lines[1]).toContain('"Ana Perez","L","2","3"');
      expect(csv).not.toContain("Carlos Diaz");
      expect(csv).not.toContain("Diana Rojas");
    } finally {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    }
  });

  it("sorts attendance descending and preserves name tie-breaking", async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn().mockReturnValue("blob:attendance");
    vi.stubGlobal("URL", class extends URL {
      static createObjectURL = createObjectURL;
      static revokeObjectURL = vi.fn();
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    try {
      render(<AttendanceExport people={people} canExport />);
      await user.click(screen.getByRole("button", { name: "Exportar Asistencia..." }));
      await user.selectOptions(screen.getByRole("combobox", { name: "Ordenar por" }), "attendance");
      await user.click(screen.getByRole("button", { name: "Descendente" }));
      await user.click(screen.getByRole("checkbox", { name: "Incluir personas con 0 asistencias" }));
      await user.click(screen.getByRole("button", { name: "Exportar" }));

      const csv = await readCsv(createObjectURL);
      const lines = csv.split("\r\n");
      expect(lines[1]).toContain("Ana Perez");
      expect(lines[2]).toContain("Luis Mora");
      expect(lines[3]).toContain("Diana Rojas");
      expect(lines[4]).toContain("Carlos Diaz");
    } finally {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    }
  });

  it("exports PDF and closes the dialog", async () => {
    const user = userEvent.setup();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    render(
      <AttendanceExport
        people={people}
        attendanceDates={["2026-01-10"]}
        canExport
      />,
    );

    await user.click(screen.getByRole("button", { name: "Exportar Asistencia..." }));
    await user.click(screen.getByRole("button", { name: "PDF" }));
    await user.click(screen.getByRole("checkbox", { name: "Incluir personas con 0 asistencias" }));
    await user.click(screen.getByRole("button", { name: "Exportar" }));

    expect(pdfMock.save).toHaveBeenCalledOnce();
    expect(pdfMock.save.mock.calls[0][0]).toMatch(/^asistencia-personas-.+\.pdf$/);
    expect(screen.queryByRole("dialog", { name: "Exportar asistencia" })).not.toBeInTheDocument();

    vi.restoreAllMocks();
  });
});
