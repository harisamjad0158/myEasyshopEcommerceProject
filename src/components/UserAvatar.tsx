"use client";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { User } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

type UserAvatarProps = {
  src?: string;
  name?: string;
  className?: string;
};

const ALLOWED_HOST = "lh3.googleusercontent.com";

const isAllowedAvatar = (src?: string) => {
  if (!src) return false;
  try {
    const url = new URL(src);
    return url.protocol === "https:" && url.hostname === ALLOWED_HOST;
  } catch {
    return false;
  }
};

/** Round avatar: Google profile photo when available, otherwise an icon. */
const UserAvatar = ({ src, name, className }: UserAvatarProps) => {
  const t = useT();
  const [failed, setFailed] = useState(false);
  const showImage = isAllowedAvatar(src) && !failed;

  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-primary-foreground",
        className
      )}
      data-testid="user-avatar"
    >
      {showImage ? (
        <Image
          src={src as string}
          alt={name ? t("{name}'s profile picture", { name: t(name) }) : t("Profile picture")}
          fill
          sizes="96px"
          referrerPolicy="no-referrer"
          className="object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <User className="h-1/2 w-1/2" aria-hidden="true" />
      )}
    </span>
  );
};

export default UserAvatar;
