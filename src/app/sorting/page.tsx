import { redirect } from "next/navigation";
import { createPrivateMetadata } from "@/lib/seo";

export const metadata = createPrivateMetadata(
  "The Sorting Ceremony",
  "Discover your place in the Technika 2K27 wizarding world.",
  "/sorting",
);

// Compatibility for existing bookmarks; registration lives at /register.
export default function SortingPage() {
  redirect("/register");
}
