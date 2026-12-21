import AuthShell from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/forms/LoginForm";
import { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Sign in | EasyShop",
};

const LoginPage = () => {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in with your email and password."
      footer={
        <>
          New to EasyShop?{" "}
          <Link href="/register" className="es-link">
            Create an account
          </Link>
        </>
      }
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
};

export default LoginPage;
