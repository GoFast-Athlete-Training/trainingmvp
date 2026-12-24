import { redirect } from "next/navigation";

export default function LegacyTaperRedirectPage() {
  redirect("/dashboard/presets");
}