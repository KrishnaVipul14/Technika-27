import { permanentRedirect } from "next/navigation";

export default function LegacyPage() {
  permanentRedirect("/alumni#alumni-registration");
}
