/**
 * PDF to Excel API route.
 *
 * The previous file contained only an unexported DOM-polyfill helper, so
 * Next.js could not compile it as a route module. Keep this endpoint explicit
 * until the real conversion implementation is connected; never return a
 * fabricated successful conversion.
 */

export const runtime = "nodejs";

export async function POST(): Promise<Response> {
  return Response.json(
    {
      success: false,
      error: "PDF to Excel conversion is temporarily unavailable.",
      code: "PDF_TO_EXCEL_NOT_IMPLEMENTED",
    },
    { status: 501 }
  );
}
