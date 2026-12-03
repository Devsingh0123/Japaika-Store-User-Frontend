export async function register() {
  if (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_RUNTIME === "nodejs"
  ) {
    const { init } = await import("nextjs-server-inspector");

    init({ port: 9119 });
  }
}