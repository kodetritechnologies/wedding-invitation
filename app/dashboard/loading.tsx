import { Loader2 } from "lucide-react";

export default function DashboardLoading() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#FAF6EE]">
      <div className="text-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#720E16] mx-auto" />
        <p className="text-sm text-stone-600 font-medium">Loading workspace...</p>
      </div>
    </div>
  );
}

