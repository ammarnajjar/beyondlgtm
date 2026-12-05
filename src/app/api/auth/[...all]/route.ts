import { auth } from "@/lib/auth";

// Better Auth handler processes both GET and POST
export const GET = auth.handler;
export const POST = auth.handler;
