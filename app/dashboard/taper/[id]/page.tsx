import { redirect } from "next/navigation";

export default function LegacyTaperIdRedirectPage() {
  redirect("/dashboard/presets");
}