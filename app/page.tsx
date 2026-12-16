import { Suspense } from "react";
import { connection } from "next/server";
import HomeClient from "./HomeClient";
import {
  getPublicCategoriesServer,
  getPublishedTemplatesServer,
} from "@/lib/server/publicData";

async function HomeServerLoader() {
  await connection();
  const [{ templates, defaultTemplate }, categories] = await Promise.all([
    getPublishedTemplatesServer(),
    getPublicCategoriesServer(),
  ]);

  const normalizedCategories = categories.map((c) => ({
    ...c,
    href: c.href || `/templates?category=${encodeURIComponent(c.slug || "")}`,
  }));

  return (
    <HomeClient
      initialTemplates={templates}
      initialDefaultTemplate={defaultTemplate}
      initialCategories={normalizedCategories}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeClient />}>
      <HomeServerLoader />
    </Suspense>
  );
}
