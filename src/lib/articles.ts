import {
  getEmDashCollection,
  getTaxonomyTerms,
  type TaxonomyTerm,
  type ContentEntry,
  type InferCollectionData,
} from "emdash";

import { reviewTypes, type ReviewType } from "./reviews";

export type Article = ContentEntry<InferCollectionData<"posts">>;

export function published(date: Date) {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export async function articles(
  limit: number,
  category?: string,
  cursor?: string,
  review?: ReviewType,
) {
  const result = await getEmDashCollection("posts", {
    limit,
    cursor,
    where: category
      ? {
          category,
          ...(category === "reviews" && review ? { review_type: reviewTypes[review].value } : {}),
        }
      : undefined,
    orderBy: { published_at: "desc" },
  });
  if (result.error) throw result.error;
  return result;
}

export async function relatedReviews(type: ReviewType, slug: string) {
  const { entries, error } = await getEmDashCollection("posts", {
    where: { category: "reviews", review_type: reviewTypes[type].value, review_slug: slug },
    orderBy: { published_at: "desc" },
    limit: 6,
  });
  if (error) throw error;
  return entries;
}

export async function categories() {
  const tree = await getTaxonomyTerms("category", { includeCounts: false });
  function flatten(terms: TaxonomyTerm[]): TaxonomyTerm[] {
    return terms.flatMap((term) => [term, ...flatten(term.children ?? [])]);
  }
  return flatten(tree);
}
