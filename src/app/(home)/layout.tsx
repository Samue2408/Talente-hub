import Navbar from "@/components/navbar";
import Sidebar from "@/components/sidebar";

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<div className="flex">
            <Sidebar></Sidebar>
			<div className="w-5/6">
				<Navbar></Navbar>
            	{children}
			</div>
        </div>
	);
}