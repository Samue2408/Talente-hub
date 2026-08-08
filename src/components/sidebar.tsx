"use client";

import IconsByName from './iconsByName';
import { usePathname } from 'next/navigation';


const items = [
    {
        "name": "Dashboard",
        "icon": "house",
        "link": "/dashboard"
    },
    {
        "name": "Candidatos",
        "icon": "book-user",
        "link": "/candidatos"
    }
];

function isActive(link: string){
    return usePathname() === link;
}
export default function Sidebar(){
    return (

        <div className="bg-(--color-primary) w-75 h-screen items-center p-6">

            <div className='flex flex-col gap-2.5'>
                {
                    items.map((item) => (

                        <a key={item.name} href={item.link} className={`flex gap-2.5 items-center px-4 py-2 rounded-lg font-semibold text-white ${isActive(item.link) ? 'bg-(--color-secondary)' : 'hover:bg-(--color-secondary)/50'}`}>
                            <IconsByName size={20} strokeWidth={1.5} name={item.icon} />
                            <span>{item.name}</span>
                        </a>

                    ))
                }
            </div>
        </div>

    )
}