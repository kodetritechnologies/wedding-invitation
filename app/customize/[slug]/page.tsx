import { Suspense } from "react";
import { connection } from "next/server";
import { Sparkles } from "lucide-react";
import CustomizeClient from "./CustomizeClient";
import { getTemplateDetailServer } from "@/lib/server/publicData";

async function CustomizeServerLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const template = await getTemplateDetailServer(slug);

  return <CustomizeClient slug={slug} initialTemplate={template as any} />;
}

export default function CustomizePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center">
          <Sparkles className="w-7 h-7 animate-spin text-[#720E16]" />
        </div>
      }
    >
      <CustomizeServerLoader params={params} />
    </Suspense>
  );
}
