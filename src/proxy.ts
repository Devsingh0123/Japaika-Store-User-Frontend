import { NextResponse, type NextRequest } from "next/server";
import {
  COUNTRY_COOKIE_MAX_AGE_SECONDS,
  COUNTRY_COOKIE_NAME,
  getCountrySegment,
  parseCountryParam,
  resolveMarketCountry,
} from "@/lib/market";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const firstSegment = pathname.split("/")[1];
  const urlCountry = parseCountryParam(firstSegment);

  if (urlCountry) {
    const response = NextResponse.next();
    const existingCookie = request.cookies.get(COUNTRY_COOKIE_NAME)?.value;
    if (existingCookie?.toUpperCase() !== urlCountry) {
      response.cookies.set(COUNTRY_COOKIE_NAME, urlCountry, {
        path: "/",
        maxAge: COUNTRY_COOKIE_MAX_AGE_SECONDS,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      });
    }
    return response;
  }

  const preferredCountry = resolveMarketCountry(
    request.cookies.get(COUNTRY_COOKIE_NAME)?.value
  );
  const segment = getCountrySegment(preferredCountry);
  const targetUrl = request.nextUrl.clone();
  targetUrl.pathname = pathname === "/" ? `/${segment}` : `/${segment}${pathname}`;
  targetUrl.search = search;

  return NextResponse.redirect(targetUrl, 307);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|webp|gif|ico|css|js|map|txt|xml|json)$).*)",
  ],
};
