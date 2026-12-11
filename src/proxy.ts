import { getAuthContext } from "@/lib/auth/auth";
import { NextRequest, NextResponse } from "next/server";

const PUBLIC_PATHS = ["/login", "/invitacion"];

function isPublicPath(path: string): boolean {
  return PUBLIC_PATHS.some(
    (publicPath) => path === publicPath || path.startsWith(`${publicPath}/`),
  );
}

export default async function proxy(request: NextRequest) {
  const currentPath = request.nextUrl.pathname;

  if (isPublicPath(currentPath)) {
    return NextResponse.next();
  }

  try {
    const auth = await getAuthContext();

    if (!auth) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    return NextResponse.next();
  } catch {
    return NextResponse.redirect(new URL("/login", request.url));
  }
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
