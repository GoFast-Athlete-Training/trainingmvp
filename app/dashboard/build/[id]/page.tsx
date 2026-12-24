import { redirect } from "next/navigation";

/** Legacy build_preset editor — use Plan presets. */
export default function LegacyBuildIdRedirectPage() {
  redirect("/dashboard/presets");
}