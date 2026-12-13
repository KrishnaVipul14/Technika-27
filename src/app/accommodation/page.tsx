import { permanentRedirect } from "next/navigation";

export default function LegacyPage() {
  permanentRedirect("/delegate#campus-stays");
}
