"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/services/auth";

export default function Home() {
  const router = useRouter();
  const { user, loading } = useSession();
  useEffect(() => { if (!loading) router.replace(user ? (user.role === "admin" ? "/admin" : "/teacher") : "/login"); }, [loading, user, router]);
  return null;
}
