import { NextResponse, type NextRequest } from "next/server";
import { seed } from "@/mocks/db";

// The client catalogue shell can stream before the page calls notFound().
// Only merchant listings have IDs that cannot be resolved on the server.
const slugs = new Set(seed().products.map((p) => p.slug));
export function middleware(request: NextRequest) {
  const slug = request.nextUrl.pathname.split("/")[2];
  if (slugs.has(slug) || /-m-[a-f0-9-]{36}$/.test(slug))
    return NextResponse.next();
  return NextResponse.rewrite(new URL("/404", request.url), { status: 404 });
}
export const config = { matcher: "/p/:slug" };
