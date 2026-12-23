import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  setAttendanceMock,
  getRoleBadgeMock,
  pushMock,
  replaceMock,
  registerLocaleMock,
  pdfSaveMock,
  pdfOutputMock,
  sendTelegramAttendanceChannelMock,
} = vi.hoisted(() => ({
  setAttendanceMock: vi.fn(),
  getRoleBadgeMock: vi.fn(),
  pushMock: vi.fn(),
  replaceMock: vi.fn(),
  registerLocaleMock: vi.fn(),
  pdfSaveMock: vi.fn(),
  pdfOutputMock: vi.fn(),
  sendTelegramAttendanceChannelMock: vi.fn(),
}));
const mockedRouter = { push: pushMock, replace: replaceMock };

vi.mock("../actions/actions", () => ({
  setAttendance: setAttendanceMock,
}));

vi.mock("../actions/telegram-actions", () => ({
  sendTelegramAttendanceChannel: sendTelegramAttendanceChannelMock,
}));

vi.mock("../utils/person-role-badge", () => ({
  getRoleBadge: getRoleBadgeMock,
}));

vi.mock("../components/AraratLogo", () => ({
  default: () => <span role="img" aria-label="Logo Iglesia Ararat" />,
}));

vi.mock("jspdf", () => ({
  jsPDF: class {
    internal = {
      pageSize: {
        getWidth: () => 210,
        getHeight: () => 297,
      },
    };
    setProperties = vi.fn();
    setFont = vi.fn();
    setFontSize = vi.fn();
    setLineWidth = vi.fn();
    text = vi.fn();
    line = vi.fn();
    splitTextToSize = (text: string) => [text];
    addImage = vi.fn();
    addPage = vi.fn();
    save = pdfSaveMock;
    output = pdfOutputMock;
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => mockedRouter,
}));

vi.mock("react-datepicker", () => ({
  registerLocale: registerLocaleMock,
  default: ({
    selected,
    onChange,
    disabled,
    dayClassName,
    showMonthDropdown,
    showYearDropdown,
    dropdownMode,
    customInput,
  }: {
    selected: Date | null;
    onChange: (date: Date | null) => void;
    disabled?: boolean;
    dayClassName: (date: Date) => string;
    showMonthDropdown?: boolean;
    showYearDropdown?: boolean;
    dropdownMode?: string;
    customInput?: React.ReactElement<{ inputMode?: string }>;
  }) => (
    <button
      type="button"
      data-testid="datepicker"
      data-selected={selected ? toDateString(selected) : ""}
      data-weekday-class={dayClassName(new Date(2026, 6, 15))}
      data-weekend-class={dayClassName(new Date(2026, 6, 19))}
      data-month-dropdown={showMonthDropdown}
      data-year-dropdown={showYearDropdown}
      data-dropdown-mode={dropdownMode}
      data-input-mode={customInput?.props.inputMode}
      disabled={disabled}
      onClick={() => onChange(new Date(2026, 6, 15))}
    >
      datepicker
    </button>
  ),
}));

import AttendanceClient from "./AttendanceClient";

type Person = {
  id: string;
  id_number: string | null;
  home_phone?: string | null;
  cell_phone?: string | null;
  birth_date?: string | null;
  attendance_count?: number;
  first_name: string;
  last_name: string;
  person_type: string;
  notes: string | null;
};

function makePeople(): Person[] {
  return [
    { id: "p1", id_number: "V-123", first_name: "Ana", last_name: "Perez", person_type: "member", notes: "Needs prayer\nCall next week", attendance_count: 3 },
    { id: "p2", id_number: "V-999", first_name: "Luis", last_name: "Mora", person_type: "visitor", notes: null, attendance_count: 2 },
    { id: "p3", id_number: null, first_name: "Carla", last_name: "Rivas", person_type: "visitor", notes: "  \n ", attendance_count: 1 },
  ];
}

function toDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

describe("AttendanceClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
      configurable: true,
      value: vi.fn(function (this: HTMLDialogElement) { this.setAttribute("open", ""); }),
    });
    Object.defineProperty(HTMLDialogElement.prototype, "close", {
      configurable: true,
      value: vi.fn(function (this: HTMLDialogElement) { this.removeAttribute("open"); }),
    });

    setAttendanceMock.mockResolvedValue({ success: true });
    sendTelegramAttendanceChannelMock.mockResolvedValue({ success: true });
    pdfOutputMock.mockReturnValue(new Blob(["pdf"], { type: "application/pdf" }));
    getRoleBadgeMock.mockImplementation((role: string) => ({
      label: role.toUpperCase(),
      classes: "bg-slate-100 text-slate-800",
    }));
  });

  it("generates a PDF with all attendees for the selected date, independently of the search", async () => {
    const { container } = render(
        <AttendanceClient
          people={makePeople()}
          initialLogs={[{ person_id: "p1" }, { person_id: "p2" }]}
          currentDate="2026-07-15"
          serverToday={toDateString(new Date())}
          attendanceDates={[]}
        />,
      );

      fireEvent.change(screen.getByRole("textbox", { name: "Buscar Persona" }), { target: { value: "ana" } });
      const button = screen.getByRole("button", { name: "Imprimir" });
      expect(button).toHaveClass("flex", "flex-none", "items-center", "whitespace-nowrap");
      expect(button).toHaveClass("text-[14px]");
      expect(button.parentElement).toHaveClass("flex-nowrap", "whitespace-nowrap");
      expect(screen.getByText("Asistentes: 2", { selector: "span" })).toHaveClass("text-[13px]", "whitespace-nowrap");
      fireEvent.click(button);
      await waitFor(() => {
        expect(pdfSaveMock).toHaveBeenCalledWith("Asistencia-Ararat-2026-07-15.pdf");
      });
      await waitFor(() => {
        expect(sendTelegramAttendanceChannelMock).toHaveBeenCalledWith(
          expect.stringMatching(
            /^📋 <b>Listado de asistencia impreso<\/b>\ndel Miércoles, 15 de julio de 2026\nImpreso el (lunes|martes|miércoles|jueves|viernes|sábado|domingo), \d{1,2} de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre) de \d{4} a las \d{2}:\d{2} (AM|PM)\nMiembros: 1\nVisitantes: 1\n-+\nTotal: 2$/,
          ),
        );
      });

      const report = container.querySelector("section[aria-label='Listado de asistencia para imprimir']") as HTMLElement;
      expect(report).toHaveClass("hidden", "print:block");
      expect(within(report).getByRole("img", { name: "Logo Iglesia Ararat", hidden: true })).toBeInTheDocument();
      expect(report).toHaveTextContent("Miércoles, 15 de julio de 2026");
      expect(report).toHaveTextContent(/Impreso el (lunes|martes|miércoles|jueves|viernes|sábado|domingo), \d{1,2} de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre) de \d{4} a las \d{2}:\d{2} (AM|PM)/);
      expect(report).toHaveTextContent("Asistentes: 2");
      expect(report).toHaveTextContent("Miembros: 1");
      expect(report).toHaveTextContent("Visitantes: 1");
      expect(report).toHaveTextContent("Ana Perez");
      expect(report).toHaveTextContent("Luis Mora");
      expect(report).not.toHaveTextContent("Carla Rivas");
  });

  it("shows a formatted phone in the printout, preferring cell phone", () => {
    const today = toDateString(new Date());
    const people = [
      { ...makePeople()[0], home_phone: "0212-1111111", cell_phone: "0414-1234567" },
      { ...makePeople()[1], home_phone: "0212-9999999", cell_phone: null },
      { ...makePeople()[2], home_phone: null, cell_phone: null },
      { id: "p4", id_number: "  ", home_phone: null, cell_phone: null, first_name: "David", last_name: "Soto", person_type: "visitor", notes: null },
    ];
    const { container } = render(
      <AttendanceClient
        people={people}
        initialLogs={people.map((person) => ({ person_id: person.id }))}
        currentDate={today}
        serverToday={today}
        attendanceDates={[]}
      />,
    );

    const card = (name: string) => {
      const element = screen.getByText(name, { selector: "span" }).closest("label");
      if (!element) throw new Error(`No se encontró la tarjeta de ${name}`);
      return element;
    };
    expect(card("Ana Perez")).toHaveTextContent("Cédula: V-123");
    expect(card("Luis Mora")).toHaveTextContent("Cédula: V-999");
    expect(card("Carla Rivas")).not.toHaveTextContent("Cédula:");
    expect(card("David Soto")).not.toHaveTextContent("Cédula:");

    const rows = Array.from(container.querySelectorAll<HTMLTableRowElement>("section[aria-label='Listado de asistencia para imprimir'] tbody tr"));
    expect(rows.find((row) => row.textContent?.includes("Ana Perez"))?.cells[1]).toHaveTextContent("(0414)123-4567");
    expect(rows.find((row) => row.textContent?.includes("Luis Mora"))?.cells[1]).toHaveTextContent("(0212)999-9999");
    expect(rows.find((row) => row.textContent?.includes("Carla Rivas"))?.cells[1]).toHaveTextContent("sin telefono");
    expect(rows.find((row) => row.textContent?.includes("David Soto"))?.cells[1]).toHaveTextContent("sin telefono");
  });

  it("updates printable member and visitor totals when attendance changes", async () => {
    const today = toDateString(new Date());
    const people = [
      ...makePeople(),
      { id: "p4", id_number: null, first_name: "David", last_name: "Soto", person_type: "leader", notes: null },
    ];
    const { container } = render(
      <AttendanceClient
        people={people}
        initialLogs={[{ person_id: "p1" }, { person_id: "p4" }]}
        currentDate={today}
        serverToday={today}
        attendanceDates={[]}
      />,
    );
    const report = container.querySelector("section[aria-label='Listado de asistencia para imprimir']");
    expect(report).toHaveTextContent("Asistentes: 2 personas");
    expect(report).toHaveTextContent("Miembros: 1");
    expect(report).toHaveTextContent("Visitantes: 0");

    const visitor = screen.getByText("Luis Mora").closest("label");
    if (!visitor) throw new Error("No se encontró la tarjeta del visitante");
    fireEvent.click(within(visitor).getByRole("checkbox"));
    expect(report).toHaveTextContent("Asistentes: 3 personas");
    expect(report).toHaveTextContent("Miembros: 1");
    expect(report).toHaveTextContent("Visitantes: 1");
    await screen.findByText("Asistencia registrada");
  });

  it("shows age indicators next to the corresponding names in the printable list", () => {
    const people = [
      { ...makePeople()[0], last_name: "Perez (B)" },
      { ...makePeople()[1], last_name: "Mora (N)" },
      { ...makePeople()[2], last_name: "Rivas (A)" },
      { id: "p4", id_number: null, first_name: "David", last_name: "Soto", person_type: "visitor", notes: null },
    ];
    const { container } = render(
      <AttendanceClient
        people={people}
        initialLogs={people.map((person) => ({ person_id: person.id }))}
        currentDate="2026-07-15"
        serverToday={toDateString(new Date())}
        attendanceDates={[]}
      />,
    );

    const rows = Array.from(container.querySelectorAll<HTMLTableRowElement>("section[aria-label='Listado de asistencia para imprimir'] tbody tr"));
    expect(rows.find((row) => row.textContent?.includes("Ana Perez"))?.cells[0]).toHaveTextContent("Bebé 👶");
    expect(rows.find((row) => row.textContent?.includes("Luis Mora"))?.cells[0]).toHaveTextContent("Niño 👦");
    expect(rows.find((row) => row.textContent?.includes("Carla Rivas"))?.cells[0]).toHaveTextContent("Adolescente 👱");
    expect(rows.find((row) => row.textContent?.includes("David Soto"))?.cells[0]).toHaveTextContent(/^David Soto$/);
    expect(screen.getAllByText(/📅 Asistencias:/)).toHaveLength(4);
  });

  it("calculates age badges from birth_date", () => {
    const people = [
      { ...makePeople()[0], birth_date: "2024-01-01" },
      { ...makePeople()[1], birth_date: "2018-01-01" },
      { ...makePeople()[2], birth_date: "2012-01-01" },
    ];

    const { container } = render(
      <AttendanceClient
        people={people}
        initialLogs={people.map((person) => ({ person_id: person.id }))}
        currentDate="2026-07-15"
        serverToday="2026-07-15"
        attendanceDates={[]}
      />,
    );

    const report = container.querySelector("section[aria-label='Listado de asistencia para imprimir']");
    expect(report).toHaveTextContent("Ana Perez");
    expect(report).toHaveTextContent("Bebé 👶");
    expect(report).toHaveTextContent("Luis Mora");
    expect(report).toHaveTextContent("Niño 👦");
    expect(report).toHaveTextContent("Carla Rivas");
    expect(report).toHaveTextContent("Adolescente 👱");
  });

  it("uses the attendance date in the PDF filename", async () => {
    render(
      <AttendanceClient
        people={makePeople()}
        initialLogs={[{ person_id: "p1" }]}
        currentDate="2026-07-15"
        serverToday="2026-07-15"
        attendanceDates={[]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Imprimir" }));
    await waitFor(() => {
      expect(pdfSaveMock).toHaveBeenCalledWith("Asistencia-Ararat-2026-07-15.pdf");
    });
  });

  it("shares the PDF through the mobile share sheet when files are supported", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", {
      ...navigator,
      share,
      canShare: () => true,
    });

    render(
      <AttendanceClient
        people={makePeople()}
        initialLogs={[{ person_id: "p1" }]}
        currentDate="2026-07-15"
        serverToday="2026-07-15"
        attendanceDates={[]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Imprimir" }));

    await waitFor(() => {
      expect(share).toHaveBeenCalledWith(expect.objectContaining({
        title: "Listado de asistencia",
        text: "Asistencia de Ararat - 2026-07-15",
        files: [expect.any(File)],
      }));
    });
    expect(sendTelegramAttendanceChannelMock).toHaveBeenCalledOnce();
  });

  it("notifies Telegram even when the mobile share sheet is cancelled", async () => {
    const abortError = new Error("Share cancelled");
    abortError.name = "AbortError";
    const share = vi.fn().mockRejectedValue(abortError);
    vi.stubGlobal("navigator", {
      ...navigator,
      share,
      canShare: () => true,
    });

    render(
      <AttendanceClient
        people={makePeople()}
        initialLogs={[{ person_id: "p1" }]}
        currentDate="2026-07-15"
        serverToday="2026-07-15"
        attendanceDates={[]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Imprimir" }));

    expect(await screen.findByText("PDF generado y notificado")).toBeInTheDocument();
    expect(pdfSaveMock).toHaveBeenCalledWith("Asistencia-Ararat-2026-07-15.pdf");
    expect(sendTelegramAttendanceChannelMock).toHaveBeenCalledOnce();
  });

  it("keeps PDF generation successful when the Telegram notification fails", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    sendTelegramAttendanceChannelMock.mockRejectedValueOnce(new Error("Telegram no disponible"));

    render(
      <AttendanceClient
        people={makePeople()}
        initialLogs={[{ person_id: "p1" }]}
        currentDate="2026-07-15"
        serverToday="2026-07-15"
        attendanceDates={[]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Imprimir" }));

    expect(await screen.findByText("PDF generado; no se pudo enviar el aviso por Telegram")).toBeInTheDocument();
    expect(pdfSaveMock).toHaveBeenCalledWith("Asistencia-Ararat-2026-07-15.pdf");
    expect(consoleError).toHaveBeenCalledWith(
      "Error notificando el listado de asistencia por Telegram:",
      expect.any(Error),
    );
    consoleError.mockRestore();
  });

  it("prevents printing while an attendance change is being saved", async () => {
    let finishSave!: (result: { success: boolean }) => void;
    setAttendanceMock.mockReturnValueOnce(new Promise((resolve) => { finishSave = resolve; }));
    const todayString = toDateString(new Date());
    render(
      <AttendanceClient
        people={makePeople()}
        initialLogs={[]}
        currentDate={todayString}
        serverToday={todayString}
        attendanceDates={[]}
      />,
    );

    expect(screen.queryByRole("button", { name: "Imprimir" })).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    expect(screen.getByRole("button", { name: "Imprimir" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Imprimir" })).toBeDisabled();
    await act(async () => finishSave({ success: true }));
    expect(screen.getByRole("button", { name: "Imprimir" })).toBeEnabled();
  });

  it("saves and removes attendance immediately when a person is toggled", async () => {
    const todayString = toDateString(new Date());

    render(
      <AttendanceClient
        people={makePeople()}
        initialLogs={[{ person_id: "p1" }]}
        currentDate={todayString}
        serverToday={todayString}
        attendanceDates={[]}
      />,
    );

    expect(screen.getByText("Guardado automático")).toBeInTheDocument();
    expect(screen.getByText("Los cambios se guardan automáticamente")).toBeInTheDocument();
    expect(screen.getByText("Directorio")).toBeInTheDocument();
    expect(screen.getByText("Asistentes: 1", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("Total: 3")).toBeInTheDocument();
    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes).toHaveLength(3);

    fireEvent.click(screen.getAllByRole("checkbox")[1]);
    expect(screen.getByText("Asistentes: 2", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("Registrando asistencia...")).toHaveClass(
      "text-green-600",
      "dark:text-green-400",
    );

    await waitFor(() => {
      expect(setAttendanceMock).toHaveBeenCalledWith(todayString, "p3", true);
    });

    expect(await screen.findByText("Asistencia registrada")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    expect(screen.getByText("Asistentes: 1", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("Quitando asistencia...")).toHaveClass(
      "text-red-600",
      "dark:text-red-400",
    );

    await waitFor(() => {
      expect(setAttendanceMock).toHaveBeenLastCalledWith(todayString, "p1", false);
    });

    expect(await screen.findByText("Asistencia eliminada")).toHaveClass(
      "text-red-600",
      "dark:text-red-400",
    );

    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    expect(await screen.findByText("Asistencia eliminada")).toBeInTheDocument();
    expect(setAttendanceMock).toHaveBeenLastCalledWith(todayString, "p3", false);
  });

  it("reverts the selection and shows an error when saving fails", async () => {
    setAttendanceMock.mockResolvedValueOnce({ success: false, error: "database unavailable" });
    const todayString = toDateString(new Date());

    render(
      <AttendanceClient
        people={makePeople()}
        initialLogs={[]}
        currentDate={todayString}
        serverToday={todayString}
        attendanceDates={[]}
      />,
    );

    const checkbox = screen.getAllByRole("checkbox")[0];
    fireEvent.click(checkbox);
    expect(screen.getByText("Asistentes: 1", { selector: "span" })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Error al actualizar asistencia: database unavailable")).toHaveClass(
        "text-red-600",
        "dark:text-red-400",
      );
    });

    expect(screen.getAllByRole("checkbox")[0]).not.toBeChecked();
    expect(screen.queryByText(/^Asistentes:/, { selector: "span" })).not.toBeInTheDocument();
  });

  it("shows a live attendance summary using the whole directory even when searching", async () => {
    const today = toDateString(new Date());
    render(
      <AttendanceClient
        people={makePeople()}
        initialLogs={[{ person_id: "p1" }, { person_id: "p2" }]}
        currentDate={today}
        serverToday={today}
        attendanceDates={[]}
      />,
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Buscar Persona" }), { target: { value: "ana" } });
    fireEvent.click(screen.getByRole("button", { name: "Ver resumen de asistencia" }));
    const dialog = screen.getByRole("dialog", { name: "Resumen de asistencia" });
    expect(within(dialog).getByText("Miembros").nextElementSibling).toHaveTextContent("1 (33.3%)");
    expect(within(dialog).getByText("Visitantes").nextElementSibling).toHaveTextContent("1 (33.3%)");
    expect(within(dialog).getByText("Asistentes").nextElementSibling).toHaveTextContent("2 (66.6%)");
    fireEvent.click(within(dialog).getByRole("button", { name: "Cerrar" }));
    expect(HTMLDialogElement.prototype.close).toHaveBeenCalledOnce();
    expect(dialog).not.toHaveAttribute("open");

    fireEvent.change(screen.getByRole("textbox", { name: "Buscar Persona" }), { target: { value: "" } });
    fireEvent.click(screen.getByRole("checkbox", { name: /Ana Perez/ }));
    await screen.findByText("Asistencia eliminada");
    fireEvent.click(screen.getByRole("button", { name: "Ver resumen de asistencia" }));
    expect(within(dialog).getByText("Miembros").nextElementSibling).toHaveTextContent("0 (0.0%)");
    expect(within(dialog).getByText("Asistentes").nextElementSibling).toHaveTextContent("1 (33.3%)");
    fireEvent.click(within(dialog).getByRole("button", { name: "Cerrar" }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Luis Mora/ }));
    await screen.findByText("Asistencia eliminada");
    expect(screen.queryByRole("button", { name: "Ver resumen de asistencia" })).not.toBeInTheDocument();
    expect(within(dialog).getByText("Asistentes").nextElementSibling).toHaveTextContent("0");
    expect(dialog).not.toHaveTextContent("%");
  });

  it("counts non-visitors as members in historical summaries without percentages", () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    render(
      <AttendanceClient
        people={[...makePeople(), { id: "p4", id_number: null, first_name: "David", last_name: "Soto", person_type: "leader", notes: null }]}
        initialLogs={[{ person_id: "p1" }, { person_id: "p2" }, { person_id: "p4" }]}
        currentDate={toDateString(yesterday)}
        serverToday={toDateString(new Date())}
        attendanceDates={[]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Ver resumen de asistencia" }));
    const dialog = screen.getByRole("dialog", { name: "Resumen de asistencia" });
    expect(within(dialog).getByText("Miembros").nextElementSibling).toHaveTextContent("2");
    expect(within(dialog).getByText("Visitantes").nextElementSibling).toHaveTextContent("1");
    expect(within(dialog).getByText("Asistentes").nextElementSibling).toHaveTextContent("3");
    expect(dialog).not.toHaveTextContent("%");
  });

  it("closes the summary only when clicking outside the dialog", () => {
    const today = toDateString(new Date());
    render(
      <AttendanceClient
        people={makePeople()}
        initialLogs={[{ person_id: "p1" }]}
        currentDate={today}
        serverToday={today}
        attendanceDates={[]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Ver resumen de asistencia" }));
    const dialog = screen.getByRole("dialog", { name: "Resumen de asistencia" });
    vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue({
      left: 100, right: 400, top: 100, bottom: 300, width: 300, height: 200, x: 100, y: 100, toJSON: () => ({}),
    });

    fireEvent.click(dialog, { clientX: 150, clientY: 150 });
    expect(dialog).toHaveAttribute("open");
    fireEvent.click(dialog, { clientX: 50, clientY: 150 });
    expect(dialog).not.toHaveAttribute("open");
  });

  it("keeps checked people first and sorts each group by first name", async () => {
    const todayString = toDateString(new Date());
    const { container } = render(
      <AttendanceClient
        people={makePeople()}
        initialLogs={[{ person_id: "p2" }]}
        currentDate={todayString}
        serverToday={todayString}
        attendanceDates={[]}
      />,
    );

    const getPeopleOrder = () =>
      screen.getAllByRole("checkbox").map((checkbox) =>
        checkbox.closest("label")?.querySelector("p.font-semibold")?.textContent
      );

    expect(getPeopleOrder()).toEqual(["Luis Mora", "Ana Perez", "Carla Rivas"]);

    fireEvent.click(container.querySelectorAll('input[type="checkbox"]')[2]);
    expect(getPeopleOrder()).toEqual(["Carla Rivas", "Luis Mora", "Ana Perez"]);

    await waitFor(() => {
      expect(screen.getAllByRole("checkbox")[0]).toBeEnabled();
    });

    fireEvent.click(container.querySelectorAll('input[type="checkbox"]')[0]);
    expect(getPeopleOrder()).toEqual(["Luis Mora", "Ana Perez", "Carla Rivas"]);
  });

  it("shows a person's non-empty note below their name", () => {
    render(
      <AttendanceClient
        people={makePeople()}
        initialLogs={[]}
        currentDate={toDateString(new Date())}
        serverToday={toDateString(new Date())}
        attendanceDates={[]}
      />,
    );

    const anaCard = screen.getByText("Ana Perez").closest("label");
    const note = anaCard?.querySelector("p.whitespace-pre-wrap");
    expect(note?.textContent).toBe("📝 Needs prayer\nCall next week");
    expect(screen.getByText("Carla Rivas").closest("label")?.querySelector("p.whitespace-pre-wrap")).toBeNull();
  });

  it("shows the age badge indicated by the code in the last name", () => {
    const people = [
      { ...makePeople()[0], last_name: "Perez (B)" },
      { ...makePeople()[1], last_name: "Mora (N)" },
      { ...makePeople()[2], last_name: "Rivas (A)" },
      { id: "p4", id_number: null, first_name: "David", last_name: "Soto", person_type: "visitor", notes: null },
    ];

    render(
      <AttendanceClient
        people={people}
        initialLogs={[]}
        currentDate={toDateString(new Date())}
        serverToday={toDateString(new Date())}
        attendanceDates={[]}
      />,
    );

    expect(screen.getByText("Bebé 👶").closest("label")).toHaveTextContent("Ana Perez (B)");
    expect(screen.getByText("Niño 👦").closest("label")).toHaveTextContent("Luis Mora (N)");
    expect(screen.getByText("Adolescente 👱").closest("label")).toHaveTextContent("Carla Rivas (A)");
    expect(screen.getByText("David Soto").closest("p")?.querySelector("span.bg-sky-100, span.bg-indigo-100")).toBeNull();
  });

  it("renders read-only past day and only shows attended people", () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const { container } = render(
      <AttendanceClient
        people={makePeople()}
        initialLogs={[{ person_id: "p2" }, { person_id: "p3" }]}
        currentDate={toDateString(yesterday)}
        serverToday={toDateString(new Date())}
        attendanceDates={[]}
      />,
    );

    expect(screen.getByText("Solo consulta")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();

    expect(screen.getByText("Luis Mora", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("Asistentes: 2", { selector: "span" })).toBeInTheDocument();
    expect(
      Array.from(container.querySelectorAll("label p.font-semibold")).map((person) => person.textContent),
    ).toEqual(["Carla Rivas", "Luis Mora"]);
    expect(screen.queryByText(/^Total:/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Porcentaje de asistencia")).not.toBeInTheDocument();
    expect(screen.queryByText("Ana Perez")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Asistentes" })).toBeInTheDocument();
  });

  it("applies search filter only with 3 or more chars", async () => {
    const todayString = toDateString(new Date());

    render(
      <AttendanceClient
        people={makePeople()}
        initialLogs={[]}
        currentDate={todayString}
        serverToday={todayString}
        attendanceDates={[]}
      />,
    );

    const input = screen.getByPlaceholderText("por cédula, nombre o apellido... (mínimo 3 caracteres)");

    fireEvent.change(input, { target: { value: "an" } });
    expect(screen.queryByLabelText("Porcentaje de asistencia")).not.toBeInTheDocument();
    expect(screen.getByText("Escribe al menos 3 caracteres para activar el filtro.")).toBeInTheDocument();
    expect(screen.getByText("Ana Perez")).toBeInTheDocument();
    expect(screen.getByText("Luis Mora")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "ana" } });

    expect(screen.getByText("Resultados: 1")).toBeInTheDocument();
    expect(screen.queryByText("Asistentes: 0", { selector: "span" })).not.toBeInTheDocument();
    expect(screen.getByText("Ana Perez")).toBeInTheDocument();
    expect(screen.queryByText("Luis Mora")).not.toBeInTheDocument();
  });

  it("finds attendees with and without accents in their names", () => {
    const today = toDateString(new Date());
    const people = [
      { ...makePeople()[0], first_name: "José" },
      { ...makePeople()[1], first_name: "Jose" },
      makePeople()[2],
    ];
    render(
      <AttendanceClient
        people={people}
        initialLogs={[]}
        currentDate={today}
        serverToday={today}
        attendanceDates={[]}
      />,
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Buscar Persona" }), { target: { value: "jose" } });
    expect(screen.getByText("José Perez")).toBeInTheDocument();
    expect(screen.getByText("Jose Mora")).toBeInTheDocument();
    expect(screen.queryByText("Carla Rivas")).not.toBeInTheDocument();
    expect(screen.getByText("Resultados: 2")).toBeInTheDocument();
  });

  it("navigates to selected date on date picker change", () => {
    const todayString = toDateString(new Date());
    window.history.replaceState({}, "", `/?view=attendance&local_today=${todayString}`);

    render(
      <AttendanceClient
        people={makePeople()}
        initialLogs={[]}
        currentDate={todayString}
        serverToday={todayString}
        attendanceDates={[]}
      />,
    );

    const search = screen.getByRole("textbox", { name: "Buscar Persona" });
    fireEvent.change(search, { target: { value: "999" } });
    expect(screen.getByText("Luis Mora")).toBeInTheDocument();
    expect(screen.queryByText("Ana Perez")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("datepicker"));

    expect(pushMock).toHaveBeenCalledWith(`?view=attendance&local_today=${todayString}&date=2026-07-15`);
    expect(screen.getByRole("textbox", { name: "Buscar Persona" })).toHaveValue("");
  });

  it("allows graphical date selection without opening the mobile keyboard", () => {
    render(
      <AttendanceClient
        people={makePeople()}
        initialLogs={[]}
        currentDate={toDateString(new Date())}
        serverToday={toDateString(new Date())}
        attendanceDates={[]}
      />,
    );

    const datePicker = screen.getByTestId("datepicker");
    expect(datePicker).toHaveAttribute("data-month-dropdown", "true");
    expect(datePicker).toHaveAttribute("data-year-dropdown", "true");
    expect(datePicker).toHaveAttribute("data-dropdown-mode", "select");
    expect(datePicker).toHaveAttribute("data-input-mode", "none");
  });

  it("clears success message automatically after timeout", async () => {
    vi.useFakeTimers();

    try {
      const todayString = toDateString(new Date());

      render(
        <AttendanceClient
          people={makePeople()}
          initialLogs={[]}
          currentDate={todayString}
          serverToday={todayString}
          attendanceDates={[]}
        />,
      );

      await act(async () => {
        fireEvent.click(screen.getAllByRole("checkbox")[0]);
      });

      await act(async () => {
        await Promise.resolve();
      });

      expect(screen.getByText("Asistencia registrada")).toBeInTheDocument();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(2500);
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1);
      });

      expect(screen.queryByText("Asistencia registrada")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("marks dates with attendance while preserving weekend styling and updates when dates change", () => {
    const props = {
      people: makePeople(),
      initialLogs: [],
      currentDate: toDateString(new Date()),
      serverToday: toDateString(new Date()),
    };
    const { rerender } = render(
      <AttendanceClient {...props} attendanceDates={["2026-07-15", "2026-07-19"]} />,
    );

    const datepicker = screen.getByTestId("datepicker");
    expect(datepicker).toHaveAttribute("data-weekday-class", "attendance-day");
    expect(datepicker).toHaveAttribute("data-weekend-class", "weekend-day attendance-day");
    expect(screen.getByText("Fecha con asistencia")).toBeInTheDocument();

    rerender(<AttendanceClient {...props} attendanceDates={[]} />);
    expect(datepicker).toHaveAttribute("data-weekday-class", "");
    expect(datepicker).toHaveAttribute("data-weekend-class", "weekend-day");
  });

  it("corrects the server date using the browser's local day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 16, 22, 12));
    window.history.replaceState({}, "", "/?view=attendance");

    try {
      const { rerender } = render(
        <AttendanceClient
          people={makePeople()}
          initialLogs={[]}
          currentDate="2026-11-17"
          serverToday="2026-11-17"
          attendanceDates={[]}
        />,
      );

      expect(replaceMock).toHaveBeenCalledWith("?view=attendance&local_today=2026-11-16");
      rerender(
        <AttendanceClient
          people={makePeople()}
          initialLogs={[]}
          currentDate="2026-11-16"
          serverToday="2026-11-16"
          attendanceDates={[]}
        />,
      );
      expect(screen.getByTestId("datepicker")).toHaveAttribute("data-selected", "2026-11-16");
      expect(screen.getByText("Los cambios se guardan automáticamente")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("preserves an explicitly selected date when synchronizing the local day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 16, 22, 12));
    window.history.replaceState({}, "", "/?date=2026-10-10");

    try {
      render(
        <AttendanceClient
          people={makePeople()}
          initialLogs={[]}
          currentDate="2026-10-10"
          serverToday="2026-11-17"
          attendanceDates={[]}
        />,
      );

      expect(replaceMock).toHaveBeenCalledWith("?date=2026-10-10&local_today=2026-11-16");
    } finally {
      vi.useRealTimers();
    }
  });
});
