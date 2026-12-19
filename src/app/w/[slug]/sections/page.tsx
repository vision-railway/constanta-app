import { TaxonomyPage } from "@/components/taxonomy-page";

export default function SectionsPage({
  params,
}: PageProps<"/w/[slug]/sections">) {
  return <TaxonomyPage kind="section" params={params} />;
}
