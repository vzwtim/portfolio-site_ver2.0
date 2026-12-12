import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "アプリ・デジタル制作",
  description:
    "馬場雄大がつくったアプリとデジタル制作の一覧。東京時間マップ「東京の距離 / TOKYO TIME WARP」、BoardHub、StudyFlow など。",
  alternates: { canonical: "/apps" },
};

export default function AppsLayout({ children }: { children: ReactNode }) {
  return children;
}
