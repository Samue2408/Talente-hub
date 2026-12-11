import type { ReactNode } from "react";

export default function PageContainer({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-screen-2xl space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8 overflow-x-hidden">
      {children}
    </main>
  );
}
