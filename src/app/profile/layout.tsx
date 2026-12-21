import ProfileSidebar from "@/components/profile/ProfileSidebar";
import React from "react";

const layout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  return (
    <div className="profile-page bg-secondary">
      <div className="es-container">
        <div className="flex flex-col gap-6 pb-16 pt-8 lg:flex-row">
          <div className="left h-fit min-w-[250px] rounded-2xl border border-border bg-card shadow-card lg:sticky lg:top-[150px]">
            <ProfileSidebar />
          </div>
          <div className="right min-w-0 flex-1 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-7">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

export default layout;
