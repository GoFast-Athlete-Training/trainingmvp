import { redirect } from "next/navigation";

export default function LegacyParentPresetsRedirectPage() {
  redirect("/dashboard/presets");
}