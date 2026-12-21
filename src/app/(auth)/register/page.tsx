import AuthShell from "@/components/auth/AuthShell";
import SignupForm from "@/components/forms/SignupForm";
import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Create account | EasyShop",
};

const RegisterPage = () => {
  return (
    <AuthShell
      title="Create your account"
      subtitle="It only takes a minute. Passwords need at least 8 characters."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="es-link">
            Sign in
          </Link>
        </>
      }
    >
      <SignupForm />
    </AuthShell>
  );
};

export default RegisterPage;
