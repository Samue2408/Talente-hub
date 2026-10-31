"use client";
import Image from "next/image";
import IconsByName from "./iconsByName";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useTheme } from "./theme-provider";

const items = [
  {
    name: "Dashboard",
    icon: "house",
    link: "/dashboard",
  },
  {
    name: "Candidatos",
    icon: "book-user",
    link: "/candidatos",
  },
];

function isActive(link: string) {
  return usePathname() === link;
}
export default function Sidebar() {
  
  const { theme, toggleTheme } = useTheme();

  return (
    <div className={` ${theme === "dark" ? "bg-(--surface)" : "bg-(--color-primary)"} w-1/6 h-screen items-center py-6 px-4 border-r border-(--border)`}>

      <Image 
        loading="eager"
        className="mx-auto mb-6"
        width={180}
        height={80}
        src="/logo_blanco.png"
        alt="talent hub"
      /> 

      <div className="flex flex-col gap-2.5 font-text">
        {items.map((item) => (
          <Link
            key={item.name}
            href={item.link}
            className={`flex gap-2.5 items-center px-4 py-2 rounded-lg text-white text-sm
                ${isActive(item.link) ? "bg-(--color-secondary) font-semibold" : "hover:bg-(--color-secondary)/50"} `}
          >
            <IconsByName size={16} strokeWidth={isActive(item.link) ?2.5:2} name={item.icon} />
            <span>{item.name}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
