import type { Metadata } from "next";

import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { PublicTrackingView } from "@/components/tracking/public-tracking-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ trackingId: string }>;
}): Promise<Metadata> {
  const { trackingId } = await params;
  const id = decodeURIComponent(trackingId).toUpperCase();

  return {
    title: `Track ${id} — ParcelPro`,
    description:
      "Follow a ParcelPro parcel's delivery status and branch checkpoints. Personal contact details are never shown publicly.",
  };
}

export default async function TrackParcelPage({
  params,
}: {
  params: Promise<{ trackingId: string }>;
}) {
  const { trackingId } = await params;
  const decodedId = decodeURIComponent(trackingId);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70 text-slate-900">
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <PublicTrackingView trackingId={decodedId} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
