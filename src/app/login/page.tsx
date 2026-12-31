import { Wine as WineIcon } from "lucide-react";
import { GoogleLoginButton } from "./GoogleLoginButton";

const ERROR_MESSAGES: Record<string, string> = {
  forbidden_email:
    "This Google account hasn't been invited. Try another account, or ask the owner to add your email.",
  auth_failed: "Sign-in didn't complete. Please try again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERROR_MESSAGES[error] : undefined;

  return (
    <main className="min-h-dvh bg-stone-950 text-stone-100 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-3xl border border-stone-800 bg-stone-900/80 p-8 text-center shadow-2xl">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-950/70 border border-rose-800/50 text-rose-400">
          <WineIcon className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Wine Cellar</h1>
        <p className="mt-2 text-sm text-stone-400">
          Personal cellar inventory &amp; AI sommelier.
        </p>
        {message && (
          <p
            role="alert"
            className="mt-5 rounded-2xl border border-red-800/70 bg-red-950/40 p-3 text-xs text-red-200"
          >
            {message}
          </p>
        )}
        <GoogleLoginButton />
      </div>
    </main>
  );
}
