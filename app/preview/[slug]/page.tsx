import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { dbConnect } from "@/lib/dbConnect";
import InvitationTemplate from "@/models/InvitationTemplate";
import TemplatePreviewShell from "@/components/templates/TemplatePreviewShell";

interface PreviewPageProps {
  params: Promise<{ slug: string }>;
}

async function PreviewContent({ params }: PreviewPageProps) {
  await connection();
  await dbConnect();
  const { slug } = await params;

  const template = await InvitationTemplate.findOne({ slug })
    .select("slug name")
    .lean<{ slug: string; name: string } | null>();

  if (!template) {
    notFound();
  }

  return <TemplatePreviewShell slug={template.slug} title={template.name} />;
}

export default function TemplatePreviewPage({ params }: PreviewPageProps) {
  return (
    <Suspense
      fallback={
        <div className="h-[100dvh] flex items-center justify-center bg-stone-950 text-[#FDF2D0] text-sm">
          Loading preview...
        </div>
      }
    >
      <PreviewContent params={params} />
    </Suspense>
  );
}
