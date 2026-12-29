import { NextResponse } from "next/server";
import { SITE_ORIGIN, LEGACY_HOSTS } from "./lib/site-url";

export function middleware(request) {
  const host = (request.headers.get("host") || request.nextUrl.hostname).split(":")[0].toLowerCase();
  const pathname = request.nextUrl.pathname;
  if (pathname === "/migration") {
    const response = NextResponse.next();
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
  if (LEGACY_HOSTS.includes(host)) {
    const destination = new URL(SITE_ORIGIN);
    destination.pathname = pathname;
    destination.search = request.nextUrl.search;
    return NextResponse.redirect(destination, 308);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/", "/guide", "/catalog/:path*", "/robots.txt", "/sitemap.xml", "/share-preview", "/migration"] };
