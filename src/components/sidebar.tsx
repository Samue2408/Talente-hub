"use client";
import Image from "next/image";
import IconsByName from "./iconsByName";
import { usePathname } from "next/navigation";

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
  return (
    <div className="bg-(--color-primary) w-1/6 h-screen items-center py-6 px-4">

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
          <a
            key={item.name}
            href={item.link}
            className={`flex gap-2.5 items-center px-4 py-2 rounded-lg text-white text-sm
                ${isActive(item.link) ? "bg-(--color-secondary) font-semibold" : "hover:bg-(--color-secondary)/50"} `}
          >
            <IconsByName size={16} strokeWidth={isActive(item.link) ?2.5:2} name={item.icon} />
            <span>{item.name}</span>
          </a>
        ))}
      </div>
    </div>
  );
}
