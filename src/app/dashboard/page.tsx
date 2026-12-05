import { DashboardContent } from "@/components/DashboardContent";
import { Navbar } from "@/components/Navbar";

export default function DashboardPage() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-50 dark:bg-black">
      <Navbar />
      <main className="flex w-full max-w-5xl items-center justify-center mx-auto px-4 py-12">
        <div className="w-full max-w-md">
          <DashboardContent />
        </div>
      </main>
    </div>
  );
}
