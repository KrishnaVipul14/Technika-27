import { MerchandiseExperience } from "@/components/merchandise/merch-experience";
import { BreadcrumbsSchema } from "@/components/structured-data";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/merchandise");

export default function MerchandisePage() {
  return (
    <>
      <BreadcrumbsSchema path="/merchandise" />
      <MerchandiseExperience />
    </>
  );
}
