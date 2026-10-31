"use client";
import ButtonsHub from "./buttons-hub";
import InputsHub from "./inputs-hub";
import IconsByName from "./iconsByName";
import { redirect } from "next/navigation";
import { useTheme } from "./theme-provider";


interface LogoutResponse {
  success: boolean;
  message?: string;
}

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const handleLogout = async () => {
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = (await response.json()) as LogoutResponse;

      if (!response.ok) {
        throw new Error(data.message ?? "No se pudo cerrar sesión");
      }
    } catch (error) {
      console.log("Error cerrando sesión:", error);
    }

    redirect("/login");
  };

  return (
    <nav className="bg-white py-4 px-9 w-full flex justify-between items-center text-sm border-b border-(--border)">
      <div className="w-1/2">
        <InputsHub
          icon={"search"}
          placeholder="Buscar candidato"
          id="search-candidate"
        />
      </div>
      <div className="flex gap-3.5">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Activar modo claro" : "Activar modo oscuro"}
          title={theme === "dark" ? "Activar modo claro" : "Activar modo oscuro"}
          className="rounded-lg border border-(--border) p-2.5 text-foreground transition-colors hover:bg-black/5 dark:hover:bg-white/10"
        >
          <IconsByName name={theme === "dark" ? "sun" : "moon"} size={18} />
        </button>
        <ButtonsHub icon="link">Nuevo Registro</ButtonsHub>

        <ButtonsHub
          icon="log-out"
          variant="danger"
          onClick={handleLogout}
        ></ButtonsHub>
      </div>
    </nav>
  );
}
