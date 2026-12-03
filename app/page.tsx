import { Suspense } from "react";
import { ModemApp } from "@/components/ModemApp";
import { isSupabaseConfigured } from "@/lib/supabase-server";

export default function Home() {
  return (
    <Suspense fallback={null}>
      <ModemApp useMock={!isSupabaseConfigured()} />
    </Suspense>
  );
}