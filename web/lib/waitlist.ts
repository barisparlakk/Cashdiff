/** The waitlist form's hidden "website" field: people never fill it in, bots do. */
export function isBotFill(body: unknown): boolean {
  const website = (body as { website?: unknown } | null)?.website;
  return typeof website === "string" && website.trim() !== "";
}
