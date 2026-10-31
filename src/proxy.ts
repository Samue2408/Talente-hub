import { requireAuth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";

//REVISAR PORQUE AUN NO FUNCIONA O TERMINAR DE VER EL VIDEO

const protectedRoutes = [
    "/dashboard"
]

function checkIsProtectedRoute(path: string): boolean {
    return protectedRoutes.some((route) => path.startsWith(route));
}

export default async function proxy(request: NextRequest){
    const currentPath = request.nextUrl.pathname;

    const isProtectedRoute = checkIsProtectedRoute(currentPath);

    if (!isProtectedRoute) return NextResponse.next();
    
    // es una ruta protegida

    try {
        // 1. validar si tiene token

        const auth = await requireAuth();
        
          if (!auth.authenticated) {
            return redirect("/login");
          }




    } catch (error) {
        console.error("Error en la verificación de autenticación:", error);
        return NextResponse.redirect(new URL("/login", request.url));
    }

}

export const config = {
  matcher: [
    "/((?!api|_next/static1_next/image|favicon.ico).*)",
    "/dashboard",
    "/dashboard/:path*"
  ]
} 