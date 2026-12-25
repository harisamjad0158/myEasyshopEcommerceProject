import { getT } from "@/lib/i18n/server";
import AuthShell from "@/components/auth/AuthShell";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";
import { LoginForm } from "@/components/forms/LoginForm";
import { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Sign in | EasyShop",
};

const LoginPage = async () => {
  const t = await getT();
  return (
    <AuthShell
      title={t("Welcome back")}
      subtitle={t("Sign in with Google or with your email and password.")}
      footer={
        <>
          {t("New to EasyShop?")}{" "}
          <Link href="/register" className="es-link">
            {t("Create an account")}
          </Link>
        </>
      }
    >
      <Suspense>
        <GoogleSignInButton intent="login" className="mb-5" />
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
};

export default LoginPage;
