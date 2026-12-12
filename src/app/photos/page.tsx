import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "写真",
  description: "馬場雄大の写真。街と風景の記録。",
  alternates: { canonical: "/photos" },
};

import PhotosClientPage from '@/components/PhotosClientPage';

export default function PhotosPage() {
  return <PhotosClientPage />;
}