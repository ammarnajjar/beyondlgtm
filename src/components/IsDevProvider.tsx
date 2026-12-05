"use client";

import { useState } from "react";
import { LoginContext } from "@/components/Login";

export function IsDevProvider({ children }: { children: React.ReactNode }) {
  const [isDev] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  });

  return <LoginContext value={{ isDev }}>{children}</LoginContext>;
}
