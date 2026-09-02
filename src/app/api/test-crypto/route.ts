export async function GET() {
  try {
    const salt = crypto.getRandomValues(new Uint8Array(16))

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode("password-de-prueba"),
      "PBKDF2",
      false,
      ["deriveBits"],
    )

    const hash = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt,
        iterations: 100_000,
        hash: "SHA-256",
      },
      key,
      256,
    )

    return Response.json({
      success: true,
      hashLength: hash.byteLength,
    })
  } catch (error) {
    console.error(error)

    return Response.json(
      {
        success: false,
        error: String(error),
      },
      { status: 500 },
    )
  }
}
