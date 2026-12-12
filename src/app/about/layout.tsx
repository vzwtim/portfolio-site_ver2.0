import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: { absolute: "馬場雄大について | ぼくは五目飯" },
  description:
    "馬場雄大（Yudai Baba）の経歴。仙台出身、東京大学工学部建築学科・東京大学大学院新領域創成科学研究科を経て、不動産開発と建築研究、デジタル制作を横断して活動しています。",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "馬場雄大について | ぼくは五目飯",
    description:
      "仙台出身、東京大学で建築を学び、不動産開発 × 建築研究 × デジタル制作を横断する馬場雄大の経歴。",
    url: "/about",
    type: "profile",
  },
};

export default function AboutLayout({ children }: { children: ReactNode }) {
  return children;
}
