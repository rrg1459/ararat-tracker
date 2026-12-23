// AttendanceClient.tsx
"use client";

import { useEffect, useRef, useState, useTransition } from "react"; // 1. Importamos useTransition
import { setAttendance } from "../actions/actions";
import { sendTelegramAttendanceChannel } from "../actions/telegram-actions";
import { getRoleBadge } from "../utils/person-role-badge";
import PersonSearch, { filterPeopleBySearch, isPersonSearchActive } from "../components/PersonSearch";
import DatePicker, { registerLocale } from "react-datepicker";
import { useRouter } from "next/navigation";
import AraratLogo from "../components/AraratLogo";

import "react-datepicker/dist/react-datepicker.css";
import { es, is } from "date-fns/locale";
import { format } from "date-fns";
import { Eye } from "lucide-react";

registerLocale("es", es);

export interface Person {
  id: string;
  id_number: string | null; // Puede ser null si no está registrada
  home_phone?: string | null;
  cell_phone?: string | null;
  birth_date?: string | null;
  created_at?: string | null;
  attendance_count?: number;
  invited_by_id?: string | null;
  first_name: string;
  last_name: string;
  person_type: string;
  notes: string | null;
}

interface AttendanceClientProps {
  people: Person[];
  initialLogs: { person_id: string }[];
  currentDate: string;
  serverToday: string;
  attendanceDates: string[];
}

function formatIdNumber(idNumber: string) {
  return idNumber.trim().replace(/^v-/i, "V-").replace(/(\d)(?=(?:\d{3})+(?!\d))/g, "$1.");
}

function formatPhone(phone: string | null | undefined) {
  const digits = phone?.replace(/\D/g, "") ?? "";

  if (digits.length === 11) {
    return `(${digits.slice(0, 4)})${digits.slice(4, 7)}-${digits.slice(7)}`;
  }

  if (digits.length === 10) {
    return `(${digits.slice(0, 3)})${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  return digits ? phone?.trim() ?? "sin telefono" : "sin telefono";
}

function getDisplayPhone(person: Person) {
  const cellPhone = person.cell_phone?.trim();
  if (cellPhone) {
    return formatPhone(cellPhone);
  }

  const homePhone = person.home_phone?.trim();
  if (homePhone) {
    return formatPhone(homePhone);
  }

  return "sin telefono";
}

function calculateAge(birthDate: string | null | undefined, referenceDate: Date): number | null {
  if (!birthDate) return null;

  const [year, month, day] = birthDate.split("-").map(Number);
  if (!year || !month || !day) return null;

  const birth = new Date(year, month - 1, day);
  if (
    birth.getFullYear() !== year ||
    birth.getMonth() !== month - 1 ||
    birth.getDate() !== day ||
    birth > referenceDate
  ) {
    return null;
  }

  let age = referenceDate.getFullYear() - birth.getFullYear();
  const monthDifference = referenceDate.getMonth() - birth.getMonth();
  if (monthDifference < 0 || (monthDifference === 0 && referenceDate.getDate() < birth.getDate())) {
    age--;
  }

  return age;
}

function formatAttendanceDate(date: Date) {
  const formattedDate = format(date, "EEEE, d 'de' MMMM 'de' yyyy", { locale: es });
  return formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);
}

function formatPrintTimestamp(date: Date) {
  return format(date, "EEEE, d 'de' MMMM 'de' yyyy 'a las' hh:mm a", { locale: es });
}

async function loadLogoDataUrl() {
  try {
    const response = await fetch("/ararat.png");
    if (!response.ok) {
      return null;
    }
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function getInviterName(inviter?: Person): string {
  const firstName = inviter?.first_name.trim().split(/\s+/)[0] ?? "";
  const lastName = inviter?.last_name.trim().split(/\s+/)[0] ?? "";
  return [firstName, lastName].filter(Boolean).join(" ");
}

function AgeBadges({ lastName, age }: { lastName: string; age: number | null }) {
  return (
    <>
      {(lastName.includes("(B)") || lastName.includes("(b)") || (age !== null && age >= 0 && age <= 3)) && (
        <span className="bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-400 text-[10px] px-2 py-0.5 rounded-full font-medium inline-flex items-center gap-0.5 print:ml-1 print:text-black">
          Bebé 👶
        </span>
      )}
      {(lastName.includes("(N)") || lastName.includes("(n)") || (age !== null && age >= 4 && age <= 12)) && (
        <span className="bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400 text-[10px] px-2 py-0.5 rounded-full font-medium inline-flex items-center gap-0.5 print:ml-1 print:text-black">
          Niño 👦
        </span>
      )}
      {(lastName.includes("(A)") || lastName.includes("(a)") || (age !== null && age >= 13 && age <= 17)) && (
        <span className="bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400 text-[10px] px-2 py-0.5 rounded-full font-medium inline-flex items-center gap-0.5 print:ml-1 print:text-black">
          Adolescente 👱
        </span>
      )}
    </>
  );
}

export default function AttendanceClient({ people, initialLogs, currentDate, serverToday, attendanceDates }: AttendanceClientProps) {

  const router = useRouter();
  const [isPending, startTransition] = useTransition(); // 2. Inicializamos el hook de transición

  const selectedDate: Date | null = currentDate ? new Date(`${currentDate}T00:00:00`) : new Date();
  const isSelectedToday = currentDate === serverToday;

  const [searchTerm, setSearchTerm] = useState("");
  const dateKey = currentDate || serverToday;
  const [attendedIdsByDate, setAttendedIdsByDate] = useState<Record<string, Set<string>>>({});
  const attendedIds = attendedIdsByDate[dateKey] ?? new Set(initialLogs.map((log) => log.person_id));
  const [pendingPersonIds, setPendingPersonIds] = useState<Set<string>>(new Set());
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [message, setMessage] = useState("");
  const [printedAt, setPrintedAt] = useState<Date>(() => new Date());
  const summaryDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const updatePrintTimestamp = () => setPrintedAt(new Date());
    window.addEventListener("beforeprint", updatePrintTimestamp);
    return () => window.removeEventListener("beforeprint", updatePrintTimestamp);
  }, []);

  useEffect(() => {
    const localToday = format(new Date(), "yyyy-MM-dd");
    if (serverToday !== localToday) {
      const params = new URLSearchParams(window.location.search);
      params.set("local_today", localToday);
      startTransition(() => {
        router.replace(`?${params.toString()}`);
      });
    }
  }, [router, serverToday]);

  useEffect(() => {
    if (!message) {
      return;
    }

    const timeoutId = setTimeout(() => {
      setMessage("");
    }, 2500);

    return () => clearTimeout(timeoutId);
  }, [message]);

  const hasRecords = isSelectedToday ? people.length > 0 : initialLogs.length > 0;
  const attendanceDateSet = new Set(attendanceDates);

  async function handlePrint() {
    if (isGeneratingPdf || attendedPeople.length === 0) {
      return;
    }

    const printTimestamp = new Date();
    setPrintedAt(printTimestamp);
    setIsGeneratingPdf(true);
    setMessage("Generando PDF...");

    try {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const margin = 12;
      let y = 18;

      pdf.setProperties({
        title: `Asistencia-Ararat-${dateKey}`,
      });

      const logoDataUrl = await loadLogoDataUrl();
      if (logoDataUrl) {
        pdf.addImage(logoDataUrl, "PNG", margin, 8, 34, 34);
        y = 18;
      }

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(18);
      pdf.text("Listado de asistencia", 112, y);
      y += 9;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11);
      pdf.text('del ' + (selectedDate ? formatAttendanceDate(selectedDate) : dateKey), 112, y);
      y += 6;
      pdf.setFontSize(9);
      pdf.text(`Impreso el ${formatPrintTimestamp(printTimestamp)}`, 112, y);
      pdf.setFontSize(11);
      y = 56;
      pdf.text(`Miembros: ${attendedPeople.filter((person) => person.person_type === "member").length} personas`, margin, y);
      y += 6;
      pdf.text(`Visitantes: ${attendedPeople.filter((person) => person.person_type === "visitor").length} personas`, margin, y);
      y += 6;
      pdf.text(`Total de asistentes: ${attendedPeople.length} personas`, margin, y);
      y += 10;

      pdf.setFont("helvetica", "bold");
      pdf.text("Nombre", margin, y);
      pdf.text("Teléfono", 112, y);
      pdf.text("Tipo", 168, y);
      y += 4;
      pdf.setLineWidth(0.3);
      pdf.line(margin, y, 198, y);
      y += 7;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      for (const person of attendedPeople) {
        if (y > 278) {
          pdf.addPage();
          y = 18;
          pdf.setFont("helvetica", "bold");
          pdf.text("Nombre", margin, y);
          pdf.text("Teléfono", 112, y);
          pdf.text("Tipo", 168, y);
          y += 4;
          pdf.line(margin, y, 198, y);
          y += 7;
          pdf.setFont("helvetica", "normal");
        }

        let inviter: Person | undefined;
        let inviterName = "";
        const firstTime = format(selectedDate ? selectedDate : new Date(), "yyyyMMdd");
        const created = person.created_at ? format(new Date(person.created_at), "yyyyMMdd") : "";
        const isFirstTime = created === firstTime;

        if (person.invited_by_id && isFirstTime) {
          inviter = people.find(p => p.id === person.invited_by_id);
          inviterName = getInviterName(inviter);
        }

        let ageLabel = "";
        if (person.last_name.includes("(B)") || person.last_name.includes("(b)")) ageLabel = " (Bebé)";
        if (person.last_name.includes("(N)") || person.last_name.includes("(n)")) ageLabel = " (Niño)";
        if (person.last_name.includes("(A)") || person.last_name.includes("(a)")) ageLabel = " (Adolescente)";
        const nameLines = pdf.splitTextToSize(`${person.first_name} ${person.last_name}${ageLabel}`, 92) as string[];
        const phone = getDisplayPhone(person);
        const role = getRoleBadge(person.person_type).label;
        const rowHeight = Math.max(nameLines.length * 5, 7);

        nameLines.forEach((line, index) => pdf.text(line, margin, y + index * 5));
        if (inviterName) {
          const lastNameLine = nameLines[nameLines.length - 1] ?? "";
          const inviterY = y + (nameLines.length - 1) * 5;
          const labelX = margin + pdf.getTextWidth(lastNameLine) + 2;
          pdf.text("(", labelX, inviterY);
          const labelTextX = labelX + pdf.getTextWidth("(");
          pdf.setFont("helvetica", "italic");
          pdf.text("invitado por:", labelTextX, inviterY);
          const nameX = labelTextX + pdf.getTextWidth("invitado por: ");
          pdf.setFont("helvetica", "normal");
          pdf.text(inviterName, nameX, inviterY);
          pdf.line(nameX, inviterY + 1, nameX + pdf.getTextWidth(inviterName), inviterY + 1);
          pdf.text(")", nameX + pdf.getTextWidth(inviterName), inviterY);
        }
        pdf.text(phone, 112, y);
        pdf.text(isFirstTime ? "1ra vez" : role, 168, y);
        y += rowHeight + 4;
      }

      const filename = `Asistencia-Ararat-${dateKey}.pdf`;
      const pdfBlob = pdf.output("blob") as Blob;
      const pdfFile = new File([pdfBlob], filename, { type: "application/pdf" });
      const shareData: ShareData = {
        title: "Listado de asistencia",
        text: `Asistencia de Ararat - ${dateKey}`,
        files: [pdfFile],
      };
      const members = attendedPeople.filter((person) => person.person_type === "member").length;
      const visitors = attendedPeople.filter((person) => person.person_type === "visitor").length;
      const telegramMessage = [
        "📋 <b>Listado de asistencia impreso</b>",
        `del ${selectedDate ? formatAttendanceDate(selectedDate) : dateKey}`,
        `Impreso el ${formatPrintTimestamp(printTimestamp)}`,
        `Miembros: ${members}`,
        `Visitantes: ${visitors}`,
        `--------------------`,
        `Total: ${attendedPeople.length}`,
      ].join("\n");
      const telegramNotification = sendTelegramAttendanceChannel(telegramMessage)
        .then(() => true)
        .catch((error) => {
          console.error("Error notificando el listado de asistencia por Telegram:", error);
          return false;
        });
      const canShareFiles =
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare(shareData);
      let pdfWasShared = false;

      if (canShareFiles) {
        try {
          await navigator.share(shareData);
          pdfWasShared = true;
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError") {
            pdf.save(filename);
          } else {
            pdf.save(filename);
          }
        }
      } else {
        pdf.save(filename);
      }

      const telegramWasSent = await telegramNotification;
      if (telegramWasSent) {
        setMessage(pdfWasShared ? "PDF compartido y notificado" : "PDF generado y notificado");
      } else {
        setMessage("PDF generado; no se pudo enviar el aviso por Telegram");
      }
    } catch (error) {
      console.error("Error generando PDF:", error);
      setMessage("No se pudo generar el PDF");
    } finally {
      setIsGeneratingPdf(false);
    }
  }

  async function handleCheckboxChange(personId: string) {
    if (pendingPersonIds.has(personId)) {
      return;
    }

    const attended = !attendedIds.has(personId);
    setAttendedIdsByDate((prev) => {
      const currentIds = prev[dateKey] ?? new Set(initialLogs.map((log) => log.person_id));
      const newIds = new Set(currentIds);

      if (attended) {
        newIds.add(personId);
      } else {
        newIds.delete(personId);
      }

      return { ...prev, [dateKey]: newIds };
    });
    setPendingPersonIds((prev) => new Set(prev).add(personId));
    setMessage(attended ? "Registrando asistencia..." : "Quitando asistencia...");

    const result = await setAttendance(dateKey, personId, attended);

    if (result.success) {
      setMessage(attended ? "Asistencia registrada" : "Asistencia eliminada");
    } else {
      setAttendedIdsByDate((prev) => {
        const revertedIds = new Set(prev[dateKey] ?? initialLogs.map((log) => log.person_id));

        if (attended) {
          revertedIds.delete(personId);
        } else {
          revertedIds.add(personId);
        }

        return { ...prev, [dateKey]: revertedIds };
      });
      setMessage(`Error al actualizar asistencia: ${result.error}`);
    }

    setPendingPersonIds((prev) => {
      const next = new Set(prev);
      next.delete(personId);
      return next;
    });
  }

  const handleDateChange = (date: Date | null) => {
    setMessage("");
    if (date) {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      const dateString = `${year}-${month}-${day}`;

      setSearchTerm("");

      // 3. Envolvemos el router.push en startTransition para rastrear la carga del servidor
      const params = new URLSearchParams(window.location.search);
      params.set("date", dateString);
      startTransition(() => {
        router.push(`?${params.toString()}`);
      });
    }
  };

  const filteredPeople = filterPeopleBySearch(people, searchTerm);
  const attendedPeople = people
    .filter((person) => attendedIds.has(person.id))
    .sort((first, second) =>
      first.first_name.localeCompare(second.first_name, "es", { sensitivity: "base" })
    );

  const visiblePeople = [
    ...(isSelectedToday
      ? filteredPeople
      : filteredPeople.filter((person) => attendedIds.has(person.id))),
  ].sort((first, second) =>
    Number(attendedIds.has(second.id)) - Number(attendedIds.has(first.id)) ||
    first.first_name.localeCompare(second.first_name, "es", { sensitivity: "base" })
  );

  const attendedVisitors = attendedPeople.filter((person) => person.person_type === "visitor").length;
  const attendedMembers = attendedIds.size - attendedVisitors;
  const showPercentages = isSelectedToday && attendedIds.size > 0 && people.length > 0;
  const memberPercentage = showPercentages ? Number(((attendedMembers / people.length) * 100).toFixed(1)) : 0;
  const visitorPercentage = showPercentages ? Number(((attendedVisitors / people.length) * 100).toFixed(1)) : 0;
  const isDestructiveMessage =
    message === "Quitando asistencia..." ||
    message === "Asistencia eliminada" ||
    message.startsWith("Error al actualizar asistencia:");
  const summaryRows = [
    { label: "Miembros", count: attendedMembers, percentage: memberPercentage },
    { label: "Visitantes", count: attendedVisitors, percentage: visitorPercentage },
    { label: "Asistentes", count: attendedIds.size, percentage: memberPercentage + visitorPercentage },
  ];

  return (
    <div className="max-w-3xl mx-auto bg-white p-6 rounded-xl shadow-xs border border-zinc-200 dark:bg-zinc-800 dark:border-zinc-700 print:max-w-none print:border-0 print:p-0 print:shadow-none print:bg-white">
      <div className="print:hidden">

        {/* Selector de fecha y botón de guardar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-100 dark:border-zinc-700 pb-6 mb-6">
          <div>
            <label className="block text-sm font-medium mb-1 text-zinc-700 dark:text-zinc-300">
              Seleccionar Fecha
            </label>

            <DatePicker
              selected={selectedDate}
              onChange={handleDateChange}
              dateFormat="dd/MMM/yyyy"
              placeholderText="Elige un día"
              locale="es"
              showMonthDropdown
              showYearDropdown
              dropdownMode="select"
              customInput={<input inputMode="none" />}
              maxDate={new Date()}
              disabled={isPending} // Deshabilitar el input temporalmente mientras procesa
              dayClassName={(date) => {
                const day = date.getDay();
                const dateString = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
                return [
                  day === 0 || day === 6 ? "weekend-day" : "",
                  attendanceDateSet.has(dateString) ? "attendance-day" : "",
                ].filter(Boolean).join(" ");
              }}
              className="p-2 w-full sm:w-[140px] rounded-md border border-zinc-300 bg-transparent focus:outline-blue-500 font-medium text-zinc-900 dark:text-zinc-100 text-center disabled:opacity-50"
            />
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="text-emerald-600 dark:text-emerald-400" aria-hidden="true">●</span> Fecha con asistencia
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4">
            {message && (
              <p
                className={`text-sm font-medium sm:whitespace-nowrap ${isDestructiveMessage
                  ? "text-red-600 dark:text-red-400"
                  : "text-green-600 dark:text-green-400"
                  }`}
              >
                {message}
              </p>
            )}

            {isSelectedToday ? (
              !!!message && (
                <p className="text-sm italic text-zinc-500 dark:text-zinc-400">
                  <span className="sm:hidden">Guardado automático</span>
                  <span className="hidden sm:inline">Los cambios se guardan automáticamente</span>
                </p>
              )
            ) : (
              <p className="text-sm italic text-zinc-500 dark:text-zinc-400">
                Solo consulta
              </p>
            )}
          </div>
        </div>

        {/* 4. CONTROL DE ESTADO DE TRANSICIÓN */}
        {isPending ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            {/* Un spinner CSS simple y elegante */}
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-zinc-500 italic text-sm text-center dark:text-zinc-400 animate-pulse">
              Procesando...
            </p>
          </div>
        ) : !hasRecords && !isSelectedToday ? (
          <p className="text-zinc-500 italic text-sm text-center py-8 dark:text-zinc-400">
            No se registraron asistencias <br />en este día
          </p>
        ) : (
          <>
            <PersonSearch value={searchTerm} onChange={setSearchTerm} />

            {/* Listado de personas */}
            <div className="flex flex-col gap-2">
              {(visiblePeople.length > 0 || attendedIds.size > 0) && (
                <div className="flex items-center justify-between mb-2">
                  <h3 className="hidden sm:block text-sm font-semibold uppercase tracking-wider text-zinc-400">
                    {isSelectedToday ? "Directorio" : "Asistentes"}
                  </h3>
                  <div className="ml-auto flex w-full flex-nowrap items-center justify-end gap-1 whitespace-nowrap sm:w-auto sm:gap-2">
                    {attendedIds.size > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={handlePrint}
                          disabled={attendedPeople.length === 0 || pendingPersonIds.size > 0 || isGeneratingPdf}
                          className="flex flex-none flex-nowrap items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-600 px-2 py-2 text-[14px] font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 sm:gap-2 sm:px-3 sm:text-sm disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                            <path d="M6 14h12v7H6zM18 12h.01" />
                          </svg>
                          <span className="hidden lg:inline-flex">
                            Imprimir
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => summaryDialog.current?.showModal()}
                          aria-label="Ver resumen de asistencia"
                          title="Ver resumen de asistencia"
                          className="inline-flex flex-none items-center rounded-full bg-green-100 p-1.5 text-green-800 hover:bg-green-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 sm:p-2 dark:bg-green-900/40 dark:text-green-300 dark:hover:bg-green-900/60"
                        >
                          <Eye size={18} aria-hidden="true" />
                        </button>
                      </>
                    )}
                    {attendedIds.size > 0 && (
                      <span className="flex-none whitespace-nowrap rounded-full bg-zinc-100 px-1.5 py-0.5 text-[13px] font-medium text-zinc-700 sm:px-2.5 sm:text-sm dark:bg-zinc-700 dark:text-zinc-200">
                        Asistentes: {attendedIds.size}
                      </span>
                    )}
                    {isSelectedToday && searchTerm.trim().length === 0 && (
                      <span className="flex-none whitespace-nowrap rounded-full bg-zinc-100 px-1.5 py-0.5 text-[13px] font-medium text-zinc-700 sm:px-2.5 sm:text-sm dark:bg-zinc-700 dark:text-zinc-200">
                        Total: {visiblePeople.length}
                      </span>
                    )}
                    {isPersonSearchActive(searchTerm) && (
                      <span className="text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 px-2.5 py-0.5 rounded-full">
                        Resultados: {visiblePeople.length}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {visiblePeople.length === 0 ? (
                <p className="text-zinc-500 italic text-sm text-center py-6 dark:text-zinc-400">
                  No se encontraron personas que coincidan con la búsqueda
                </p>
              ) : (
                visiblePeople.map((person) => {
                  const isChecked = attendedIds.has(person.id);

                  const currentRole = getRoleBadge(person.person_type);

                  const age = calculateAge(person.birth_date, new Date());

                  return (
                    <label
                      key={person.id}
                      className={`flex items-center justify-between p-3.5 rounded-lg border transition-all select-none ${!isSelectedToday ? 'cursor-default' : 'cursor-pointer'
                        } ${isChecked && isSelectedToday
                          ? 'bg-blue-50/50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-900/50'
                          : 'bg-zinc-50 border-zinc-100 hover:bg-zinc-100 dark:bg-zinc-700/50 dark:border-zinc-600 dark:hover:bg-zinc-700'
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        {isSelectedToday && (
                          <input
                            type="checkbox"
                            checked={isChecked}
                            disabled={pendingPersonIds.has(person.id)}
                            onChange={() => handleCheckboxChange(person.id)}
                            className="w-5 h-5 rounded border-zinc-300 text-blue-600 focus:ring-blue-500 cursor-pointer disabled:cursor-wait disabled:opacity-50"
                          />
                        )}
                        <div>
                          {person.id_number?.trim() && (
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                              Cédula: {formatIdNumber(person.id_number)}
                            </p>
                          )}
                          <p className="font-semibold text-sm text-zinc-800 dark:text-zinc-200 flex items-center gap-1 flex-wrap">
                            <span>{person.first_name} {person.last_name}</span>
                            <AgeBadges lastName={person.last_name} age={age} />
                          </p>
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 mt-1">
                            📅 Asistencias: <strong className="font-bold">{person.attendance_count ?? 0}</strong>
                          </span>
                          {person.notes?.trim() && (
                            <p className="text-xs text-amber-700 dark:text-amber-300 mt-1 whitespace-pre-wrap">
                              <span aria-hidden="true">📝 </span>
                              {person.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium ${currentRole.classes}`}>
                        {currentRole.label}
                      </span>
                    </label>
                  );
                })
              )}
            </div>
          </>
        )}
        <dialog
          ref={summaryDialog}
          aria-labelledby="attendance-summary-title"
          onClick={(event) => {
            const bounds = event.currentTarget.getBoundingClientRect();
            if (event.target === event.currentTarget && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) {
              event.currentTarget.close();
            }
          }}
          className="backdrop:bg-black/40 p-6 rounded-lg shadow-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 w-[calc(100%-2rem)] max-w-sm fixed top-32 left-1/2 -translate-x-1/2 m-0 text-zinc-900 dark:text-zinc-100"
        >
          <h2 id="attendance-summary-title" className="text-lg font-bold mb-4">Resumen de asistencia</h2>
          <dl className="space-y-2">
            {summaryRows.map(({ label, count, percentage }, index) => {
              const isTotal = label === "Asistentes";
              return (
                <div key={label} className={isTotal ? "border-t-2 border-zinc-300 pt-3 dark:border-zinc-600" : ""}>
                  <div className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 ${isTotal
                    ? "bg-green-100 text-green-900 dark:bg-green-900/40 dark:text-green-200"
                    : "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
                    }`}>
                    <dt className="flex items-center gap-2 font-semibold">
                      <span aria-hidden="true" className="w-4 text-center text-lg font-bold text-green-700 dark:text-green-400">
                        {isTotal ? "=" : index > 0 ? "+" : ""}
                      </span>
                      {label}
                    </dt>
                    <dd className={isTotal ? "text-lg font-bold whitespace-nowrap" : "font-semibold whitespace-nowrap"}>
                      {count}{showPercentages && ` (${percentage.toFixed(1)}%)`}
                    </dd>
                  </div>
                </div>
              );
            })}
          </dl>
          <button
            type="button"
            onClick={() => summaryDialog.current?.close()}
            className="mt-5 rounded-md bg-zinc-200 px-3 py-1.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-300 dark:bg-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-600"
          >
            Cerrar
          </button>
        </dialog>
      </div>
      <section className="hidden print:block print:text-black" aria-label="Listado de asistencia para imprimir">
        <div className="flex items-center gap-4 border-b border-zinc-400 pb-4 mb-4">
          <AraratLogo size={60} priority />
          <div>
            <h2 className="text-xl font-bold">Listado de asistencia</h2>
            <p>{selectedDate ? formatAttendanceDate(selectedDate) : dateKey}</p>
            <p>Impreso el {printedAt ? formatPrintTimestamp(printedAt) : formatPrintTimestamp(new Date())}</p>
            <p>Asistentes: {attendedPeople.length} personas</p>
            <p>Miembros: {attendedPeople.filter((person) => person.person_type === "member").length} personas</p>
            <p>Visitantes: {attendedPeople.filter((person) => person.person_type === "visitor").length} personas</p>
          </div>
        </div>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-zinc-400 text-left">
              <th className="py-2 pr-3">Nombre</th>
              <th className="py-2 pr-3">Teléfono</th>
              <th className="py-2">Tipo</th>
            </tr>
          </thead>
          <tbody>
            {attendedPeople.map((person) => (
              <tr key={person.id} className="border-b border-zinc-200 break-inside-avoid">
                <td className="py-2 pr-3">
                  {person.first_name} {person.last_name}
                  <AgeBadges
                    lastName={person.last_name}
                    age={calculateAge(person.birth_date, selectedDate)}
                  />
                </td>
                <td className="py-2 pr-3">{getDisplayPhone(person)}</td>
                <td className="py-2">{getRoleBadge(person.person_type).label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}