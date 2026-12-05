import { Navbar } from "@/components/Navbar";

export default function ProtectedLayout({ children }: React.PropsWithChildren) {
  return (
    <>
      <Navbar />
      <main className="flex flex-1 bg-zinc-50 px-4 py-12 dark:bg-black">{children}</main>
    </>
  );
}
