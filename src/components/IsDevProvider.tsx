"use client";

import { useEffect, useState } from "react";
import { LoginContext } from "@/components/Login";

export function IsDevProvider({ children }: { children: React.ReactNode }) {
  const [isDev, setIsDev] = useState(false);

  useEffect(() => {
    const hostname = window.location.hostname;
    setIsDev(hostname === "localhost" || hostname === "127.0.0.1");
  }, []);

  return <LoginContext value={{ isDev }}>{children}</LoginContext>;
}
