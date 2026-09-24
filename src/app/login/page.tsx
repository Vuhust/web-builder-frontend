"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Script from "next/script";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Loading } from "@/components/common/Loading";
import {
  fetchAuthOptions,
  loginDevSso,
  loginGoogleSso,
  type AuthOptions,
} from "@/features/auth/api";
import { useAuth } from "@/features/auth/AuthProvider";
import type { AuthUser } from "@/lib/authSession";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: Record<string, unknown>) => void;
          renderButton: (el: HTMLElement, cfg: Record<string, unknown>) => void;
        };
      };
    };
  }
}

function LoginInner() {
  const t = useTranslations();
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get("next") || "/";
  const { user, loading, setUser } = useAuth();

  const [options, setOptions] = useState<AuthOptions | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && user) router.replace(next);
  }, [loading, user, router, next]);

  useEffect(() => {
    void fetchAuthOptions()
      .then(setOptions)
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!options?.googleEnabled || !options.googleClientId) return;
    const el = document.getElementById("google-btn");
    if (!el || !window.google) return;
    window.google.accounts.id.initialize({
      client_id: options.googleClientId,
      callback: async (resp: { credential: string }) => {
        setBusy(true);
        setError("");
        try {
          const data = await loginGoogleSso(resp.credential);
          setUser(data.user);
          router.replace(next);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Google login failed");
        } finally {
          setBusy(false);
        }
      },
    });
    window.google.accounts.id.renderButton(el, {
      theme: "outline",
      size: "large",
      width: 320,
      text: "continue_with",
    });
  }, [options, next, router, setUser]);

  const submitDev = async () => {
    setBusy(true);
    setError("");
    try {
      const data = await loginDevSso({ email, name });
      setUser(data.user as AuthUser);
      router.replace(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  };

  const quick = async (em: string, nm: string) => {
    setEmail(em);
    setName(nm);
    setBusy(true);
    setError("");
    try {
      const data = await loginDevSso({ email: em, name: nm });
      setUser(data.user);
      router.replace(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      {options?.googleEnabled ? (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
        />
      ) : null}
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-100">
        <p className="text-sm font-medium text-pink-600">{t("app.name")}</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          {t("login.title")}
        </h1>
        <p className="mt-2 text-sm text-slate-500">{t("login.subtitle")}</p>

        {options?.googleEnabled ? (
          <div className="mt-6">
            <p className="mb-2 text-xs font-medium text-slate-500">
              {t("login.googleHint")}
            </p>
            <div id="google-btn" className="flex justify-center" />
          </div>
        ) : null}

        {options?.devLoginEnabled ? (
          <div className="mt-6 space-y-3 border-t border-slate-100 pt-6">
            <p className="text-xs font-medium text-slate-500">
              {t("login.devHint")}
            </p>
            <Input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("login.namePlaceholder")}
            />
            <Button
              className="w-full"
              disabled={busy || !email.includes("@")}
              onClick={() => void submitDev()}
            >
              {busy ? t("login.busy") : t("login.ssoContinue")}
            </Button>
            <div className="flex flex-col gap-2 pt-2">
              <Button
                variant="outline"
                className="w-full"
                disabled={busy}
                onClick={() =>
                  void quick("admin@sitebuilder.local", "Platform Admin")
                }
              >
                {t("login.asAdmin")}
              </Button>
              <Button
                variant="outline"
                className="w-full"
                disabled={busy}
                onClick={() =>
                  void quick("customer@sitebuilder.local", "Demo Customer")
                }
              >
                {t("login.asCustomer")}
              </Button>
            </div>
          </div>
        ) : null}

        {error ? <p className="mt-4 text-sm text-red-500">{error}</p> : null}

        <p className="mt-6 text-center text-xs text-slate-400">
          <Link href="/#templates" className="underline">
            {t("login.browseTemplates")}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const t = useTranslations();
  return (
    <Suspense fallback={<Loading className="py-32" text={t("common.loading")} />}>
      <LoginInner />
    </Suspense>
  );
}
