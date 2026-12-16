"use client";

import { useRef, useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export interface AttendanceExportPerson {
  id: string;
  first_name: string;
  last_name: string;
  person_type: string;
  home_phone?: string | null;
  cell_phone?: string | null;
  email?: string | null;
  birth_date?: string | null;
  first_visit_date?: string | null;
  baptized_at?: string | null;
  notes?: string | null;
  invited_by_id?: string | null;
  attendance_count: number;
}

export interface AttendanceExportLog {
  person_id: string | number;
  created_at: string;
}

interface AttendanceExportProps {
  people: AttendanceExportPerson[];
  attendanceLogs?: AttendanceExportLog[];
  attendanceDates?: string[];
  canExport: boolean;
}

function formatDateHeader(date: string) {
  if (!date) return "";
  const parsed = new Date(`${date.slice(0, 10)}T00:00:00`);
  const monthNames = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  return Number.isNaN(parsed.getTime())
    ? date
    : `${monthNames[parsed.getMonth()] ?? ""} ${parsed.getDate()}\n${parsed.getFullYear()}`;
}

export default function AttendanceExport({
  people,
  attendanceLogs = [],
  attendanceDates = [],
  canExport,
}: AttendanceExportProps) {
  const exportDialogRef = useRef<HTMLDialogElement>(null);
  const [exportFormat, setExportFormat] = useState<"csv" | "pdf">("csv");
  const [exportDirection, setExportDirection] = useState<"asc" | "desc">("asc");
  const [includeZeroAttendance, setIncludeZeroAttendance] = useState(false);
  const [onlyWithInvitations, setOnlyWithInvitations] = useState(false);
  const [exportSortBy, setExportSortBy] = useState<"name" | "invited" | "attendance">("name");

  const getFullName = (person: AttendanceExportPerson) =>
    `${person.first_name} ${person.last_name}`.trim();

  const getExportDates = () => {
    const dates = attendanceDates.length > 0
      ? attendanceDates
      : Array.from(new Set(attendanceLogs.map((log) => log.created_at)));
    return [...dates].sort((a, b) => a.localeCompare(b));
  };

  const getPersonTypeCode = (person: AttendanceExportPerson) => {
    if (person.person_type === "leader") return "L";
    if (person.person_type === "member") return "M";
    return "V";
  };

  const getInvitationCount = (person: AttendanceExportPerson) =>
    people.filter((candidate) => candidate.invited_by_id === person.id).length;

  const getExportRow = (person: AttendanceExportPerson, index: number, dates: string[]) => [
    String(index + 1),
    getFullName(person),
    getPersonTypeCode(person),
    String(getInvitationCount(person)),
    String(person.attendance_count),
    ...dates.map((date) => (
      attendanceLogs.some((log) =>
        String(log.person_id) === person.id && log.created_at === date
      )
        ? "X"
        : ""
    )),
  ];

  const getExportPeople = () => {
    const peopleWithAttendanceFilter = includeZeroAttendance
      ? [...people]
      : people.filter((person) => person.attendance_count > 0);
    const exportedPeople = onlyWithInvitations
      ? peopleWithAttendanceFilter.filter((person) => getInvitationCount(person) > 0)
      : peopleWithAttendanceFilter;

    return exportedPeople.sort((a, b) => {
      let comparison = 0;
      if (exportSortBy === "attendance") {
        comparison = a.attendance_count - b.attendance_count;
      } else if (exportSortBy === "invited") {
        comparison = getInvitationCount(a) - getInvitationCount(b);
      } else {
        comparison = getFullName(a).localeCompare(getFullName(b), "es", { sensitivity: "base" });
      }
      if (comparison === 0) {
        comparison = getFullName(a).localeCompare(getFullName(b), "es", { sensitivity: "base" });
      }
      return exportDirection === "asc" ? comparison : -comparison;
    });
  };

  const downloadCsv = (exportedPeople: AttendanceExportPerson[]) => {
    const dates = getExportDates();
    const headers = ["#", "Nombre completo", "Tipo", "INV", "Total\nAsist.", ...dates.map(formatDateHeader)];
    const csvCell = (value: string | boolean | null | undefined) => {
      let text = value == null ? "" : String(value);
      if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    };
    const dailyTotals = dates.map((date) =>
      attendanceLogs.filter((log) => log.created_at === date).length,
    );
    const csv = [
      headers.map((header) => csvCell(header)).join(","),
      ...exportedPeople.map((person, index) =>
        getExportRow(person, index, dates).map((value) => csvCell(value)).join(",")
      ),
      ["", "TOTAL POR DIA", "", "", "", ...dailyTotals.map(String)].map((value) => csvCell(value)).join(","),
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    try {
      const link = document.createElement("a");
      link.href = url;
      link.download = `asistencia-personas-${format(new Date(), "yyyyMMMdd", { locale: es })}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const downloadPdf = async (exportedPeople: AttendanceExportPerson[]) => {
    const { jsPDF } = await import("jspdf");
    const dates = getExportDates();
    const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    pdf.setProperties({ title: "Reporte de asistencia", subject: "Asistencia de personas" });
    const rowHeight = 7;
    const headerHeight = 10;
    const dateBatchSize = 15;
    const fixedColumns = ["#", "Nombre completo", "Tipo", "INV", "Total\nAsist."];
    const fixedWidths = [8, 58, 8, 10, 18];
    const dateWidth = 12;
    const drawCenteredText = (text: string, columnX: number, width: number, lineY: number) => {
      pdf.text(text, columnX + (width - pdf.getTextWidth(text)) / 2, lineY);
    };

    for (let dateStart = 0; dateStart < Math.max(dates.length, 1); dateStart += dateBatchSize) {
      if (dateStart > 0) pdf.addPage();
      const dateBatch = dates.slice(dateStart, dateStart + dateBatchSize);
      const headers = [...fixedColumns, ...dateBatch.map(formatDateHeader)];
      const columnWidths = [...fixedWidths, ...dateBatch.map(() => dateWidth)];

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(18);
      pdf.text("Reporte de asistencia", 10, 15);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.text(format(new Date(), "dd/MMM/yyyy", { locale: es }), 10, 21);

      let x = 10;
      let y = 31;
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(7);
      headers.forEach((header, index) => {
        if (index >= 5) {
          const dateParts = header.split("\n");
          drawCenteredText(dateParts[0] ?? "", x, columnWidths[index], y - 5);
          drawCenteredText(dateParts[1] ?? "", x, columnWidths[index], y - 1);
        } else if (index === 4) {
          const totalParts = header.split("\n");
          drawCenteredText(totalParts[0] ?? "", x, columnWidths[index], y - 5);
          drawCenteredText(totalParts[1] ?? "", x, columnWidths[index], y - 1);
        } else if (index === 0 || index === 2 || index === 3) {
          drawCenteredText(header, x, columnWidths[index], y - 2);
        } else {
          pdf.text(header, x + 1, y - 2);
        }
        pdf.rect(x, y - headerHeight + 2, columnWidths[index], headerHeight);
        x += columnWidths[index];
      });
      y += headerHeight - 3;

      pdf.setFont("helvetica", "normal");
      exportedPeople.forEach((person, index) => {
        if (y > 195) {
          pdf.addPage();
          y = 31;
          x = 10;

          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(7);
          headers.forEach((header, headerIndex) => {
            if (headerIndex >= 5) {
              const dateParts = header.split("\n");
              drawCenteredText(dateParts[0] ?? "", x, columnWidths[headerIndex], y - 5);
              drawCenteredText(dateParts[1] ?? "", x, columnWidths[headerIndex], y - 1);
            } else if (headerIndex === 4) {
              const totalParts = header.split("\n");
              drawCenteredText(totalParts[0] ?? "", x, columnWidths[headerIndex], y - 5);
              drawCenteredText(totalParts[1] ?? "", x, columnWidths[headerIndex], y - 1);
            } else if (headerIndex === 0 || headerIndex === 2 || headerIndex === 3) {
              drawCenteredText(header, x, columnWidths[headerIndex], y - 2);
            } else {
              pdf.text(header, x + 1, y - 2);
            }
            pdf.rect(x, y - headerHeight + 2, columnWidths[headerIndex], headerHeight);
            x += columnWidths[headerIndex];
          });
          y += headerHeight - 3;
          pdf.setFont("helvetica", "normal");
        }

        x = 10;
        const allRowValues = getExportRow(person, index, dates);
        const rowValues = allRowValues.slice(0, 5).concat(allRowValues.slice(5 + dateStart, 5 + dateStart + dateBatch.length));
        rowValues.forEach((value, columnIndex) => {
          const text = columnIndex === 1
            ? pdf.splitTextToSize(value, columnWidths[columnIndex] - 2)[0] ?? ""
            : value;
          if (columnIndex === 0 || columnIndex === 2 || columnIndex === 3 || columnIndex === 4 || columnIndex >= 5) {
            drawCenteredText(text, x, columnWidths[columnIndex], y);
          } else {
            pdf.text(text, x + 1, y);
          }
          pdf.rect(x, y - 5, columnWidths[columnIndex], rowHeight);
          x += columnWidths[columnIndex];
        });
        y += rowHeight;
      });

      x = 10;
      pdf.setFont("helvetica", "bold");
      const totalRow = ["", "TOTAL POR DIA", "", "", "", ...dateBatch.map((date) =>
        String(attendanceLogs.filter((log) => log.created_at === date).length),
      )];
      totalRow.forEach((value, index) => {
        if (index === 1) {
          pdf.text(value, x + 1, y);
        } else if (index !== 0) {
          drawCenteredText(value, x, columnWidths[index], y);
        }
        pdf.rect(x, y - 5, columnWidths[index], rowHeight);
        x += columnWidths[index];
      });
    }
    pdf.save(`asistencia-personas-${format(new Date(), "yyyyMMMdd", { locale: es })}.pdf`);
  };

  const handleExportPeople = () => {
    const columns = [
      { key: "first_name", label: "Nombres" },
      { key: "last_name", label: "Apellidos" },
      { key: "home_phone", label: "Teléfono local" },
      { key: "email", label: "Correo" },
      { key: "birth_date", label: "Fecha de nacimiento" },
      { key: "person_type", label: "Tipo de persona" },
      { key: "cell_phone", label: "Teléfono celular" },
      { key: "first_visit_date", label: "Fecha de 1era Visita" },
      { key: "baptized_at", label: "Bautizado el" },
      { key: "notes", label: "Notas" },
    ] as const satisfies readonly { key: keyof AttendanceExportPerson; label: string }[];
    const csvCell = (value: string | boolean | null | undefined) => {
      let text = value == null ? "" : String(value);
      if (/^[\s]*[=+\-@]/.test(text)) {
        text = `'${text}`;
      }
      return `"${text.replace(/"/g, '""')}"`;
    };
    const csv = [
      columns.map((column) => csvCell(column.label)).join(","),
      ...people.map((person) => columns.map((column) => csvCell(person[column.key])).join(",")),
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    try {
      const link = document.createElement("a");
      link.href = url;
      link.download = `listado-personas-${format(new Date(), "yyyyMMMdd", { locale: es })}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const handleExport = async () => {
    const exportedPeople = getExportPeople();
    if (exportedPeople.length === 0) return;
    if (exportFormat === "csv") {
      downloadCsv(exportedPeople);
    } else {
      await downloadPdf(exportedPeople);
    }
    exportDialogRef.current?.close();
  };

  if (!canExport) return null;

  return (
    <>
      <div className="ml-auto flex shrink-0 items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => exportDialogRef.current?.showModal()}
          disabled={people.length === 0}
          className="hidden lg:inline-flex shrink-0 rounded-md bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Exportar Asistencia...
        </button>
        <button
          type="button"
          onClick={handleExportPeople}
          disabled={people.length === 0}
          className="hidden lg:inline-flex shrink-0 rounded-md bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true">📥 </span>
          Exportar a CSV
        </button>
      </div>

      <dialog
        ref={exportDialogRef}
        aria-labelledby="attendance-export-title"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-zinc-200 bg-white p-6 text-zinc-900 shadow-xl backdrop:bg-black/50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
      >
        <h2 id="attendance-export-title" className="mb-5 text-lg font-bold">Exportar asistencia</h2>
        <div className="flex flex-col gap-4">
          <div>
            <span className="mb-2 block text-sm font-medium">Formato</span>
            <div className="flex gap-2" role="group" aria-label="Formato">
              {(["csv", "pdf"] as const).map((formatOption) => (
                <button
                  key={formatOption}
                  type="button"
                  aria-pressed={exportFormat === formatOption}
                  onClick={() => setExportFormat(formatOption)}
                  className={`flex-1 rounded-md border px-3 py-2 text-sm font-semibold ${
                    exportFormat === formatOption
                      ? "border-green-600 bg-green-600 text-white"
                      : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                  }`}
                >
                  {formatOption.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="mb-2 block text-sm font-medium">Dirección</span>
            <div className="flex gap-2" role="group" aria-label="Dirección">
              {(["asc", "desc"] as const).map((direction) => (
                <button
                  key={direction}
                  type="button"
                  aria-pressed={exportDirection === direction}
                  onClick={() => setExportDirection(direction)}
                  className={`flex-1 rounded-md border px-3 py-2 text-sm font-semibold ${
                    exportDirection === direction
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                  }`}
                >
                  {direction === "asc" ? "Ascendente" : "Descendente"}
                </button>
              ))}
            </div>
          </div>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Ordenar por
            <select
              value={exportSortBy}
              onChange={(event) => setExportSortBy(event.target.value as "name" | "invited" | "attendance")}
              className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
            >
              <option value="name">Nombre</option>
              <option value="invited">Invitaciones</option>
              <option value="attendance">Asistencias</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={onlyWithInvitations}
              onChange={(event) => setOnlyWithInvitations(event.target.checked)}
              className="h-4 w-4 rounded border-zinc-300"
            />
            Mostrar solo personas con invitaciones
          </label>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={includeZeroAttendance}
              onChange={(event) => setIncludeZeroAttendance(event.target.checked)}
              className="h-4 w-4 rounded border-zinc-300"
            />
            Incluir personas con 0 asistencias
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={() => exportDialogRef.current?.close()} className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-700">
            Cancelar
          </button>
          <button type="button" onClick={handleExport} className="rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700">
            Exportar
          </button>
        </div>
      </dialog>
    </>
  );
}
