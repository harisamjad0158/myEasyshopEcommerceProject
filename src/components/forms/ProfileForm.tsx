"use client";

import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { setCurrentUser, type User } from "@/lib/features/auth/authSlice";
import { googleErrorMessage } from "@/lib/auth/google-errors";
import { apiErrorMessage } from "@/lib/api/error-message";
import fetchData, { axiosInstance } from "@/lib/fetchDataFromApi";
import { useAppSelector } from "@/lib/hooks";
import { useIsClient } from "@/lib/use-is-client";
import { CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import UserAvatar from "../UserAvatar";

type Status = { kind: "success" | "error"; text: string } | null;

/**
 * Account profile: display name (saved to the account), email, and sign-in
 * methods including linking a Google account.
 */
const ProfileForm = () => {
  const t = useT();
  const dispatch = useDispatch();
  const searchParams = useSearchParams();
  const { currentUser } = useAppSelector((state) => state.authSlice);
  const isClient = useIsClient();
  const [name, setName] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [googleEnabled, setGoogleEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/google/status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { enabled: false }))
      .then((data: { enabled?: boolean }) => active && setGoogleEnabled(data.enabled === true))
      .catch(() => active && setGoogleEnabled(false));
    // Refresh the profile so link status and avatar are current.
    fetchData
      .get("/auth/me")
      .then((res) => active && dispatch(setCurrentUser(res.data as User)))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [dispatch]);

  const googleParam = searchParams.get("google");
  const googleNotice: Status =
    googleParam === "linked"
      ? { kind: "success", text: "Your Google account is now linked. You can sign in with Google." }
      : googleParam && googleErrorMessage(googleParam)
        ? { kind: "error", text: googleErrorMessage(googleParam) as string }
        : null;

  const displayName = name ?? currentUser?.name ?? "";

  const saveName = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const res = await axiosInstance.patch("/auth/me", { name: displayName });
      dispatch(setCurrentUser(res.data as User));
      setName(null);
      setStatus({ kind: "success", text: "Your name was saved." });
    } catch (error) {
      setStatus({ kind: "error", text: apiErrorMessage(error, "Could not save your name. Please try again.") });
    } finally {
      setSaving(false);
    }
  };

  // The user can already be known before this part hydrates; match the server first.
  if (!isClient || !currentUser) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label={t("Loading profile")}>
        <div className="h-24 animate-pulse rounded-xl bg-secondary" />
        <div className="h-40 animate-pulse rounded-xl bg-secondary" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="profile-form">
      {[googleNotice, status].filter(Boolean).map((notice) => (
        <p
          key={notice!.text}
          role={notice!.kind === "error" ? "alert" : "status"}
          className={
            notice!.kind === "error"
              ? "rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              : "rounded-lg border border-success/30 bg-success/5 p-3 text-sm text-success"
          }
        >
          {t(notice!.text)}
        </p>
      ))}

      <section className="flex items-center gap-4 rounded-xl border border-border p-5">
        <UserAvatar src={currentUser.avatar} name={currentUser.name} className="h-16 w-16" />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{t(currentUser.name)}</p>
          <p className="truncate text-sm text-muted-foreground">{currentUser.email}</p>
        </div>
      </section>

      <form onSubmit={saveName} className="space-y-4 rounded-xl border border-border p-5" aria-labelledby="profile-details">
        <h2 id="profile-details" className="text-base font-semibold">
          {t("Profile details")}
        </h2>
        <div>
          <label htmlFor="profile-name" className="mb-1.5 block text-sm font-medium">
            {t("Name")}
          </label>
          <input
            id="profile-name"
            name="name"
            autoComplete="name"
            required
            minLength={2}
            maxLength={60}
            value={displayName}
            onChange={(e) => setName(e.target.value)}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="profile-email" className="mb-1.5 block text-sm font-medium">
            {t("Email")}
          </label>
          <input
            id="profile-email"
            value={currentUser.email}
            readOnly
            aria-describedby="profile-email-note"
            className="h-10 w-full rounded-md border border-input bg-secondary px-3 text-sm text-muted-foreground"
          />
          <p id="profile-email-note" className="mt-1 text-xs text-muted-foreground">
            {t("Your email identifies your account and cannot be changed here.")}
          </p>
        </div>
        <Button type="submit" disabled={saving || displayName.trim().length < 2 || displayName === currentUser.name}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {t("Save changes")}
        </Button>
      </form>

      <section className="space-y-4 rounded-xl border border-border p-5" aria-labelledby="signin-methods">
        <h2 id="signin-methods" className="text-base font-semibold">
          {t("Sign-in methods")}
        </h2>
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm">
            <KeyRound className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            {t("Email and password")}
          </span>
          <span className="text-sm text-muted-foreground">
            {currentUser.hasPassword === false ? t("Not set (Google account)") : t("Set")}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm">{t("Google")}</span>
          {currentUser.googleLinked ? (
            <span className="flex items-center gap-1.5 text-sm text-success" data-testid="google-linked">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {t("Linked")}
            </span>
          ) : (
            <form method="post" action="/api/auth/google/start">
              <input type="hidden" name="intent" value="link" />
              <Button type="submit" variant="outline" size="sm" disabled={!googleEnabled} data-testid="google-link">
                {t("Link Google account")}
              </Button>
            </form>
          )}
        </div>
        {!currentUser.googleLinked && googleEnabled === false && (
          <p className="text-xs text-muted-foreground">{t("Google sign-in is not configured on this server yet.")}</p>
        )}
      </section>
    </div>
  );
};

export default ProfileForm;
