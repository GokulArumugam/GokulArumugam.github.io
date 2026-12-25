import Atlas, {
  metadata as atlasMetadata,
} from "@/content/projects/atlas.mdx";
import NoteTaker, {
  metadata as noteTakerMetadata,
} from "@/content/projects/note-taker.mdx";
import PaymentsReconciliationEngine, {
  metadata as paymentsMetadata,
} from "@/content/projects/payments-reconciliation-engine.mdx";
import WikipediaEditsPipeline, {
  metadata as wikipediaMetadata,
} from "@/content/projects/real-time-wikipedia-edits-pipeline.mdx";
import DuckDBBenchmark, {
  metadata as duckdbMetadata,
} from "@/content/posts/duckdb-spark-polars-benchmark.mdx";
import WikiStreamPipeline, {
  metadata as wikiStreamMetadata,
} from "@/content/posts/building-wiki-stream-pipeline.mdx";
import type { ComponentType } from "react";

export interface ContentMetadata {
  title: string;
  description: string;
  date?: string;
  metric?: string;
}

export interface ContentEntry {
  slug: string;
  metadata: ContentMetadata;
  Content: ComponentType;
}

const projects: ContentEntry[] = [
  {
    slug: "note-taker",
    metadata: noteTakerMetadata,
    Content: NoteTaker,
  },
  {
    slug: "atlas",
    metadata: atlasMetadata,
    Content: Atlas,
  },
  {
    slug: "real-time-wikipedia-edits-pipeline",
    metadata: wikipediaMetadata,
    Content: WikipediaEditsPipeline,
  },
  {
    slug: "payments-reconciliation-engine",
    metadata: paymentsMetadata,
    Content: PaymentsReconciliationEngine,
  },
];

const posts: ContentEntry[] = [
  {
    slug: "duckdb-spark-polars-benchmark",
    metadata: duckdbMetadata,
    Content: DuckDBBenchmark,
  },
  {
    slug: "building-wiki-stream-pipeline",
    metadata: wikiStreamMetadata,
    Content: WikiStreamPipeline,
  },
];

export const getProjects = () => projects;
export const getPosts = () => posts;
export const getProject = (slug: string) => projects.find((project) => project.slug === slug);
export const getPost = (slug: string) => posts.find((post) => post.slug === slug);

export const formatDate = (date?: string) =>
  date && new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
