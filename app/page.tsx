import { ModemApp } from "@/components/ModemApp";
import { isSupabaseConfigured } from "@/lib/supabase-server";

export default function Home() {
  return <ModemApp useMock={!isSupabaseConfigured()} />;
}