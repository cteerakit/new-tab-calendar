export type FeedbackUser = { name?: string; email?: string };

export async function fetchFeedbackUser(token: string, signal: AbortSignal): Promise<FeedbackUser | null> {
  const response = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { Authorization: `Bearer ${token}` },
    signal
  });
  if (!response.ok) return null;

  const { name, email } = await response.json();
  return {
    name: typeof name === "string" ? name : undefined,
    email: typeof email === "string" ? email : undefined
  };
}
