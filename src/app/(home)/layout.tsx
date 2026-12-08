import Navbar from "@/components/navbar";
import Sidebar from "@/components/sidebar";
import { requirePageAuth } from "@/lib/auth/auth";

export default async function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	const auth = await requirePageAuth();
	return (
		<div className="flex min-h-dvh w-full flex-col lg:h-dvh lg:min-h-0 lg:flex-row lg:overflow-hidden">
            <Sidebar
                isSuperAdmin={auth.user.role === "SUPERADMIN"}
                user={auth.user}
            />
			<div className="min-h-0 min-w-0 flex-1 lg:h-dvh lg:overflow-y-auto">
				<Navbar />
            	{children}
			</div>
        </div>
	);
}
