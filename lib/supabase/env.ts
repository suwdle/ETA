export function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim();
  const publishableKey = process.env.PUBLISHABLE_KEY?.trim();

  if (!url || !publishableKey) {
    throw new Error(
      "SUPABASE_URL and PUBLISHABLE_KEY must be configured.",
    );
  }

  let projectUrl: URL;
  try {
    projectUrl = new URL(url);
  } catch {
    throw new Error(
      "SUPABASE_URL must be the project's API URL, not a Supabase dashboard link.",
    );
  }

  if (
    projectUrl.protocol !== "https:" ||
    projectUrl.pathname !== "/" ||
    projectUrl.search ||
    projectUrl.hash
  ) {
    throw new Error(
      "SUPABASE_URL must be the project's API URL, not a Supabase dashboard link.",
    );
  }

  return { url, publishableKey };
}
