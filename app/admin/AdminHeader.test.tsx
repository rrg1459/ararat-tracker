import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { araratLogoSpy } = vi.hoisted(() => ({
  araratLogoSpy: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode } & Record<string, unknown>) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

vi.mock("../components/AraratLogo", () => ({
  default: (props: Record<string, unknown>) => {
    araratLogoSpy(props);
    return <div data-testid="ararat-logo" />;
  },
}));

vi.mock("../svg/FaSignOutAlt", () => ({
  default: () => <span>Salir</span>,
}));

vi.mock("../actions/actions", () => ({
  logout: vi.fn(),
}));

import AdminHeader from "./AdminHeader";

describe("AdminHeader", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders session information and core actions", () => {
    render(<AdminHeader userName="Ana Perez" userRole="superadmin" />);

    expect(screen.getByText("Control de Asistencia")).toBeInTheDocument();
    expect(screen.getByText("Admin Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Sesión:")).toBeInTheDocument();
    expect(screen.getByText("Ana Perez")).toBeInTheDocument();
    expect(screen.getByText("superadmin")).toBeInTheDocument();

    const homeLink = screen.getByRole("link", { name: "Gestión y Asistencia" });
    expect(homeLink).toHaveAttribute("href", "/");

    expect(screen.getByRole("button", { name: "Compartir manual de usuario" })).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Salir" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Configuración de App" })).not.toBeInTheDocument();
    expect(screen.getByText("Salir")).toBeInTheDocument();
  });

  it("shares the public PDF URL using the browser's share sheet", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { share });
    render(<AdminHeader userName="Admin" userRole="admin" />);

    fireEvent.click(screen.getByRole("button", { name: "Compartir manual de usuario" }));

    expect(share).toHaveBeenCalledWith({
      title: "Manual de usuario de Ararat",
      url: `${window.location.origin}/user-manual.pdf`,
    });
  });

  it("copies the public URL when sharing is unavailable", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    render(<AdminHeader userName="Admin" userRole="admin" />);

    fireEvent.click(screen.getByRole("button", { name: "Compartir manual de usuario" }));

    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/user-manual.pdf`);
    expect(await screen.findByRole("status")).toHaveTextContent("Enlace del manual copiado");
  });

  it("offers the URL when clipboard access fails", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
    render(<AdminHeader userName="Admin" userRole="admin" />);

    fireEvent.click(screen.getByRole("button", { name: "Compartir manual de usuario" }));

    expect(await screen.findByRole("status")).toHaveTextContent("No se pudo copiar el enlace");
    expect(screen.getByRole("link", { name: `${window.location.origin}/user-manual.pdf` }))
      .toHaveAttribute("href", `${window.location.origin}/user-manual.pdf`);
  });

  it("offers the URL when neither sharing nor clipboard is available", () => {
    vi.stubGlobal("navigator", {});
    render(<AdminHeader userName="Admin" userRole="admin" />);

    fireEvent.click(screen.getByRole("button", { name: "Compartir manual de usuario" }));

    expect(screen.getByRole("status")).toHaveTextContent("No se pudo copiar el enlace");
    expect(screen.getByRole("link", { name: `${window.location.origin}/user-manual.pdf` })).toBeInTheDocument();
  });

  it("offers the URL when sharing fails, but not when the user cancels", async () => {
    const share = vi.fn()
      .mockRejectedValueOnce(new DOMException("cancelled", "AbortError"))
      .mockRejectedValueOnce(new Error("share failed"));
    vi.stubGlobal("navigator", { share });
    render(<AdminHeader userName="Admin" userRole="admin" />);

    fireEvent.click(screen.getByRole("button", { name: "Compartir manual de usuario" }));
    await vi.waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Compartir manual de usuario" }));
    expect(await screen.findByRole("status")).toHaveTextContent("No se pudo compartir el manual");
    expect(screen.getByRole("link", { name: `${window.location.origin}/user-manual.pdf` })).toBeInTheDocument();
  });

  it("calls onHomeClick when home link is clicked", () => {
    const onHomeClick = vi.fn();

    render(
      <AdminHeader
        userName="Admin"
        userRole="admin"
        onHomeClick={onHomeClick}
      />,
    );

    fireEvent.click(screen.getByRole("link", { name: "Gestión y Asistencia" }));

    expect(onHomeClick).toHaveBeenCalledTimes(1);
  });

  it("passes logoPriority to AraratLogo and defaults to false", () => {
    const { rerender } = render(
      <AdminHeader userName="Admin" userRole="admin" />,
    );

    expect(araratLogoSpy).toHaveBeenCalled();
    expect(araratLogoSpy.mock.calls.at(-1)?.[0]).toMatchObject({
      size: 60,
      priority: false,
    });

    rerender(
      <AdminHeader userName="Admin" userRole="admin" logoPriority />,
    );

    expect(araratLogoSpy.mock.calls.at(-1)?.[0]).toMatchObject({
      size: 60,
      priority: true,
    });
  });
});
