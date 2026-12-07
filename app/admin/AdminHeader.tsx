"use client";

import Link from "next/link";
import { useState } from "react";
import { CornerDownLeft, UsersRoundCollaboration } from "lucide-react";
import AraratLogo from "../components/AraratLogo";
import FaSignOutAlt from "../svg/FaSignOutAlt";
import { logout } from "../actions/actions";

// import AppSettingsModal from "./AppSettingsModal";

interface AdminHeaderProps {
  userName: string | null;
  userRole: string | null;
  // user: { id: string; email?: string } | null;
  appSettings?: { key: string; value: number }[];
  onHomeClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  logoPriority?: boolean;
}

export default function AdminHeader({
  userName,
  userRole,
  onHomeClick,
  logoPriority = false,
  // appSettings = [],
}: AdminHeaderProps) {
  const [shareMessage, setShareMessage] = useState("");
  const [manualUrl, setManualUrl] = useState("");

  async function shareManual() {
    const url = new URL("/user-manual.pdf", window.location.origin).href;
    setShareMessage("");
    setManualUrl("");

    if (navigator.share) {
      try {
        await navigator.share({ title: "Manual de usuario de Ararat", url });
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        setManualUrl(url);
        setShareMessage("No se pudo compartir el manual. Abra o copie este enlace:");
      }
      return;
    }

    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        setShareMessage("Enlace del manual copiado. Puede pegarlo en una red social.");
        return;
      } catch {
        // Show the link below when clipboard access is denied.
      }
    }

    setManualUrl(url);
    setShareMessage("No se pudo copiar el enlace. Abra o copie este enlace:");
  }

  return (
    <header className="max-w-5xl mx-auto mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="flex items-center gap-4 justify-start min-w-0">
        <AraratLogo size={60} priority={logoPriority} />
        <div className="min-w-0 flex flex-col justify-center">
          <h1 style={{ fontSize: "20px" }} className="sm:text-3xl font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
            Control de Asistencia
          </h1>

          <p className="text-zinc-600 dark:text-zinc-400 text-sm block">
            Admin Dashboard
          </p>

          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 font-medium mt-0.5 truncate">
            Sesión: <span className="text-zinc-500 dark:text-zinc-400 font-semibold">{userName}</span>
            <span className="text-[9px] uppercase tracking-wider font-bold bg-terracota/10 text-terracota dark:bg-terracota/20 dark:text-terracota-light px-1.5 py-0.5 rounded flex-shrink-0 ml-2.5">
              {userRole}
            </span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 justify-start sm:justify-end flex-wrap w-full sm:w-auto">
        <Link
          href="/"
          onClick={onHomeClick}
          className="inline-flex items-center justify-center gap-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-md font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors text-center text-xs sm:text-sm"
        >
            Gestión y Asistencia <CornerDownLeft size={16} className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
        </Link>

        <div className="flex items-center ml-auto sm:ml-0">
          {/* <AppSettingsModal
            appSettings={appSettings}
          // userId={"52aa0f49-5f84-4104-bf66-e2ee4e3e2b9d"}
          // initialName={"Nombre"}
          // initialEmail={"Apellido"}
          /> */}
          <button
            type="button"
            onClick={shareManual}
            aria-label="Compartir manual de usuario"
            title="Compartir manual de usuario"
            className="inline-flex items-center justify-center mr-3 rounded-md p-2 text-zinc-700 hover:bg-zinc-300 dark:text-zinc-200 dark:hover:bg-zinc-600 cursor-pointer"
          >
            <UsersRoundCollaboration size={30} aria-hidden="true" />
          </button>
          <form action={logout}>
            <button
              type="submit"
              aria-label="Salir"
              className="text-zinc-700 dark:text-zinc-200 my-2 rounded-md font-semibold hover:bg-zinc-300 dark:hover:bg-zinc-600 transition-colors cursor-pointer text-sm"
            >
              <FaSignOutAlt size={30} />
            </button>
          </form>
        </div>
        {shareMessage && (
          <p role="status" className="w-full text-xs text-zinc-700 dark:text-zinc-200 break-all">
            {shareMessage}{" "}
            {manualUrl && <a href={manualUrl} className="underline">{manualUrl}</a>}
          </p>
        )}
      </div>
    </header>
  );
}