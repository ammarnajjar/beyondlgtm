export default function DevLayout({ children }: React.PropsWithChildren) {
  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  return <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">{children}</div>;
}
