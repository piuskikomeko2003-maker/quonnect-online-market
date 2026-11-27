import { redirect } from "next/navigation";
import { VendorHub } from "@/components/vendor/VendorHub";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Page() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/vendor");

  const { data: vendor } = await supabase
    .from("vendors")
    .select("id")
    .or(`owner_id.eq.${user.id},user_id.eq.${user.id}`)
    .maybeSingle();

  if (!vendor) redirect("/sell/onboarding");

  return <VendorHub />;
}
