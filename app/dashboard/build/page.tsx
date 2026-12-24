import { redirect } from "next/navigation";

/** Legacy build_preset desk — use Plan presets + phase presets. */
export default function LegacyBuildRedirectPage() {
  redirect("/dashboard/presets");
}