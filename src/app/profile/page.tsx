import ProfileForm from "@/components/forms/ProfileForm";
import { Metadata } from "next";
import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/auth/utils";

export const metadata: Metadata = {
  title: "Profile | EasyShop",
  description:
    "Manage your EasyShop account.",
};

const ProfilePage = async () => {
  // Get the token from cookies
  const cookieStore = (await cookies());
  const token = cookieStore.get("token")?.value;

  // If no token, redirect to login
  if (!token) {
    redirect("/login?redirect=/profile");
  }

  // Verify the token
  const decoded = await verifyToken(token);
  if (!decoded) {
    redirect("/login?redirect=/profile");
  }

  return (
    <section className="profile-page">
      <Suspense>
        <ProfileForm />
      </Suspense>
    </section>
  );
};

export default ProfilePage;
