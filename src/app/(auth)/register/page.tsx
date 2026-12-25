import { getT } from "@/lib/i18n/server";
import AuthShell from "@/components/auth/AuthShell";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";
import SignupForm from "@/components/forms/SignupForm";
import { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Create account | EasyShop",
};

const RegisterPage = async () => {
  const t = await getT();
  return (
    <AuthShell
      title={t("Create your account")}
      subtitle={t("It only takes a minute. Passwords need at least 8 characters.")}
      footer={
        <>
          {t("Already have an account?")}{" "}
          <Link href="/login" className="es-link">
            {t("Sign in")}
          </Link>
        </>
      }
    >
      <Suspense>
        <GoogleSignInButton intent="register" className="mb-5" />
      </Suspense>
      <SignupForm />
    </AuthShell>
  );
};

export default RegisterPage;
