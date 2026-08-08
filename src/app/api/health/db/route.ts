import { getCloudflareContext } from "@opennextjs/cloudflare";

export async function GET() {
  try {
    const { env } = await getCloudflareContext();

    const result = await env.DB
      .prepare("SELECT COUNT(*) AS total FROM candidatos")
      .first<{ total: number }>();

    return Response.json({
      success: true,
      candidates: result?.total ?? 0,
    });
  } catch (error) {
    console.error("D1 health check failed:", error);

    return Response.json(
      {
        success: false,
        error: "Database connection failed",
      },
      { status: 500 }
    );
  }
}