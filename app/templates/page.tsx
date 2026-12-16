import { Suspense } from "react";
import { connection } from "next/server";
import { Sparkles } from "lucide-react";
import TemplatesClient from "./TemplatesClient";
import {
  getPublicCategoriesServer,
  getPublishedTemplatesServer,
} from "@/lib/server/publicData";

async function TemplatesServerLoader() {
  await connection();
  const [{ templates }, categories] = await Promise.all([
    getPublishedTemplatesServer(),
    getPublicCategoriesServer(),
  ]);

  return (
    <TemplatesClient
      initialTemplates={templates}
      initialCategories={categories}
    />
  );
}

export default function TemplatesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gradient-to-b from-[#FAF4EB] to-white flex items-center justify-center">
          <Sparkles className="w-7 h-7 animate-spin text-[#720E16]" />
        </div>
      }
    >
      <TemplatesServerLoader />
    </Suspense>
  );
}
