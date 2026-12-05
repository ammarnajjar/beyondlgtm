import { IsDevProvider } from "@/components/IsDevProvider";
import { Login } from "@/components/Login";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function LoginPage() {
  return (
    <IsDevProvider>
      <div className="flex flex-1 w-full items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-black">
        <Card className="w-full max-w-md mx-auto">
          <CardHeader>
            <CardTitle>Sign in</CardTitle>
            <CardDescription>Enter your email to receive a magic link</CardDescription>
          </CardHeader>
          <CardContent>
            <Login />
          </CardContent>
          <CardFooter>
            <p className="text-sm text-muted-foreground">
              No account required. Magic link signs you in.
            </p>
          </CardFooter>
        </Card>
      </div>
    </IsDevProvider>
  );
}
