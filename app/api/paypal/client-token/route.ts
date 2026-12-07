function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isJwt(value: string): boolean {
  const parts = value.split(".");
  return parts.length === 3 && parts.every((part) => part.length > 0);
}

export async function GET() {
  const clientId =
    process.env.PAYPAL_CLIENT_ID ||
    process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID ||
    process.env.NEXT_PUBLIC_PAYPAL_CLIENT_TOKEN;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return Response.json(
      { error: "PayPal server credentials are not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const environment =
    process.env.PAYPAL_ENVIRONMENT === "production" ||
    process.env.NEXT_PUBLIC_PAYPAL_ENVIRONMENT === "production"
      ? "production"
      : "sandbox";
  const paypalApi =
    environment === "production"
      ? "https://api-m.paypal.com"
      : "https://api-m.sandbox.paypal.com";

  try {
    const tokenResponse = await fetch(`${paypalApi}/v1/oauth2/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(
          `${clientId}:${clientSecret}`
        ).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        response_type: "client_token",
        intent: "sdk_init",
      }),
      cache: "no-store",
    });

    if (!tokenResponse.ok) {
      return Response.json(
        {
          error:
            "PayPal could not issue an SDK client token. Check the server credentials, environment, and API access.",
        },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    const tokenResult: unknown = await tokenResponse.json();
    const clientToken =
      isRecord(tokenResult) && typeof tokenResult.access_token === "string"
        ? tokenResult.access_token
        : null;

    if (!clientToken || !isJwt(clientToken)) {
      return Response.json(
        { error: "PayPal did not return a valid SDK client-token JWT." },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    return Response.json(
      { clientToken, environment },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("PayPal client token generation failed.", error);
    return Response.json(
      { error: "Unable to connect to PayPal to initialize card payments." },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
