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
		<div className="flex min-h-dvh w-full flex-col lg:flex-row">
            <Sidebar
                isSuperAdmin={auth.user.role === "SUPERADMIN"}
                user={auth.user}
            />
			<div className="min-w-0 flex-1">
				<Navbar />
            	{children}
			</div>
        </div>
	);
}
