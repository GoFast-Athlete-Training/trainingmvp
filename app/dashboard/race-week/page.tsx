import { redirect } from "next/navigation";

export default function LegacyRaceWeekRedirectPage() {
  redirect("/dashboard/presets");
}