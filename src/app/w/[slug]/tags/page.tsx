import { TaxonomyPage } from "@/components/taxonomy-page";

export default function TagsPage({ params }: PageProps<"/w/[slug]/tags">) {
  return <TaxonomyPage kind="tag" params={params} />;
}
