import Image from "next/image";
import TimeMapShowcase from "@/components/TimeMapShowcase";
import Link from "next/link";
import YouTubeFeature from "@/components/YouTubeFeature";
import ProjectMotionPreview from "@/components/ProjectMotionPreview";
import HomeMotion from "@/components/HomeMotion";
import ProjectGallery from "@/components/ProjectGallery";
import { IngredientField, BlueprintField, AsanohaField, DigitalField } from "@/components/FieldBackdrop";
import { hotelProject } from "@/data/featuredProjects";
import styles from "./refresh.module.css";

const topics = [
  {
    id: "real-estate",
    number: "01",
    label: "Space Creation",
    title: "空間・創造",
    lead: "街を読み、事業を組み立て、空間をつくる。不動産への投資から建築の研究・改修まで、場所の可能性を形にします。",
    ticker: "UNDERWRITING　FIELDWORK　ARCHITECTURE　MAP　ACQUISITION",
    className: styles.topicScan,
    projects: [
      { title: "不動産開発", text: "不動産への出資、住宅・オフィスの売買、当社初のホテル開発。収支の検討と関係者との調整を通じ、事業を前へ進めます。", href: hotelProject.href!, image: hotelProject.image, ratio: "3 / 2", visual: "underwriting" },
      { title: "都市動態論", text: "地図とフィールドワークから、都市に刻まれた暮らしの痕跡や変化を読み解く。", href: "/works/master-thesis", image: "/images/figure_master.webp", ratio: "16 / 9", fit: "cover" },
      { title: "小屋改修実践PJ", text: "古い小屋を、自分たちの手で使える場所へ。調査から修繕まで、現場で考え、つくる実践。", href: "/works/odo-renovation", image: "/images/image_odo_4.jpg", ratio: "4 / 3" },
    ],
  },
  {
    id: "culture",
    number: "02",
    label: "Culture / Planning",
    title: "文化・企画",
    lead: "人が集まり、話し、何かが始まる。そのきっかけを、地域の企画や社内の文化活動、組織づくりのなかで育てています。",
    ticker: "CULTURE　PLANNING　ETHNOGRAPHY　DIALOGUE　FIELDWORK",
    className: styles.topicAsanoha,
    projects: [
      { title: "日光市今市U35実践アイデアコンペ", text: "宿場町・今市を舞台に、若手のアイデアと地域の実践をつなぐコンペ。企画・運営に加え、公式Instagramの運用や動画・ポスター制作まで担う。", href: "/works/competition-mentor-support", image: "/images/portfolio/maki-competition-cover.webp", ratio: "1800 / 1013", visual: "COMPETITION / COMMUNITY" },
      { title: "社内文化部企画", text: "地図、ワイン、ビール。好きなものを持ち寄り、部署や立場を越えて話せる場をつくる。", href: "/works/company-culture-club", image: "/images/portfolio/culture-beer-05.jpg", ratio: "1420 / 948", visual: "CULTURE / COMMUNITY" },
      { title: "組織風土改革プロジェクト", text: "部署の境界を越え、声が届き、行動につながる組織へ。対話の場と仕組みの両方から取り組む。", href: "/works/organizational-culture-reform", image: "/images/portfolio/org-culture-reform-private.webp", ratio: "987 / 642", visual: "ORGANIZATION / DIALOGUE" },
    ],
  },
  {
    id: "digital",
    number: "03",
    label: "Digital & Tech",
    title: "デジタル",
    lead: "気になることは、自分でつくって試す。コードやデータを道具に、日々の学びと仕事の進め方を少しずつ変えていきます。",
    ticker: "DX　DIGITAL　DATA　MAP　PROTOTYPE　WEB APPLICATION",
    className: styles.topicDigital,
    projects: [
      { title: "デジカフェ・デジラボ", text: "AIやデジタルを、誰もが試せる道具に。学び合い、小さくつくり、仕事に持ち帰る勉強会。", href: "/works/internal-dx-workshop", image: "/images/portfolio/dx-workshop-01.webp", ratio: "1376 / 768", fit: "contain", visual: "DX / LEARNING" },
      { title: "StudyFlow", text: "学びたいときに、ひと問ずつ。不動産の知識を繰り返し身につけるための学習アプリ。", href: "/works/studyflow", image: "/images/appview_quiz.png", ratio: "4 / 3", fit: "contain" },
      { title: "東京時間マップ", text: "時間地図・住む駅・飲む駅・旧街道。移動、暮らし、待ち合わせ、旅を、一つの地図から。", href: "/works/tokyo-time-warp", image: "/images/portfolio/time-map-product-hd.webp", ratio: "1363 / 936", fit: "contain", visual: "TOKYO TIME MAP" },
    ],
  },
];

function MotionLetters({ text }: { text: string }) {
  return <span className={styles.motionLetters} aria-label={text}>{Array.from(text).map((letter, i) => <span key={i} aria-hidden="true" style={{ "--letter-index": i } as React.CSSProperties}>{letter}</span>)}</span>;
}

export default function Home() {
  return (
    <main className={styles.page} data-home-motion>
      <HomeMotion />
      <div className={styles.readingProgress} data-reading-progress aria-hidden="true" />
      <section className={styles.masthead} aria-labelledby="home-title" data-motion-section>
        <IngredientField />
        <div className={styles.scanBeam} aria-hidden="true" />
        <div className={styles.mastCopy} data-reveal="copy">
          <p className={styles.eyebrow}>Yudai Baba / Portfolio</p>
          <h1 id="home-title" className={styles.title}><span className={styles.titleLine}><MotionLetters text="ぼくは、" /></span><span className={styles.titleLine}><MotionLetters text="五目飯。" /></span></h1>
          <div id="home-intro" className={styles.heroIntro}><p className={styles.thesis}><span className={styles.introPhrase}>建築、不動産、文化、テクノロジー。</span><br /><span className={styles.introPhrase}>違う興味を混ぜながら、</span><span className={styles.introPhrase}>場所と人の新しい可能性を</span><span className={styles.introPhrase}>つくっています。</span></p>
          <nav className={styles.actions} aria-label="ポートフォリオの見どころ">
            {topics.map((topic) => <Link className={styles.textLink} href={`#${topic.id}`} key={topic.id}>{topic.title}</Link>)}
          </nav></div>
          <Link className={styles.mobileExplore} href="#home-intro">活動を見る <span aria-hidden="true">↓</span></Link>
        </div>
        <figure className={styles.heroPlate}>
          <picture><source media="(max-width: 600px)" srcSet="/_next/image?url=%2Fimages%2Fmv_gomoku_1_mobile.jpg&w=1080&q=75" /><Image className={styles.heroImage} data-parallax="image" src="/images/mv_gomoku_1.jpg" alt="器に盛り付けた五目飯" fill priority sizes="(max-width: 760px) 100vw, 56vw" /></picture>
          <figcaption className={`${styles.plateLabel} ${styles.meta}`}>A portrait in ingredients / 01</figcaption>
        </figure>
      </section>

      {topics.map((topic) => (
        <section id={topic.id} className={`${styles.topic} ${topic.className}`} key={topic.id} aria-labelledby={`${topic.id}-title`} data-motion-section data-scene-surface>
          <span className={styles.chapterVertical} aria-hidden="true">{topic.label}</span>
          <div className={styles.backgroundIndex} aria-hidden="true">{topic.number}</div>
          {topic.id === "real-estate" && <BlueprintField />}
          {topic.id === "digital" && <DigitalField />}
          {topic.id === "culture" && <AsanohaField />}
          <div className={styles.signalLegend} aria-hidden="true">{topic.ticker}</div>

          <header className={styles.topicHeader}>
            <span className={styles.chapterNumber} aria-hidden="true">{topic.number} / 03</span>
            <div><p className={styles.meta}>{topic.label}</p><h2 id={`${topic.id}-title`} className={styles.titleLine}>{topic.title}</h2><p className={styles.topicLead}>{topic.lead}</p><div className={styles.chapterProgress} aria-hidden="true"><i /></div></div>
          </header>
          <ProjectGallery>
            {topic.projects.map((project, index) => (
              <article className={`${styles.topicProject} ${index === 0 ? styles.topicProjectLead : ""}`} key={project.href}>
                {project.href === "/works/tokyo-time-warp" ? <div><TimeMapShowcase /><Link href={project.href} className={styles.projectLink}><div className={styles.topicProjectCopy}><p className={styles.meta}>Project {String(index + 1).padStart(2, "0")}</p><h3>{project.title}<span className={styles.titleArrow} aria-hidden="true">↗</span></h3><p>{project.text}</p></div></Link></div> : project.href === "/works/odo-renovation" && project.image ? <ProjectMotionPreview image={project.image} href={project.href} title={project.title} ratio={project.ratio} fit="cover">
                  <div className={styles.topicProjectCopy}><p className={styles.meta}>Project {String(index + 1).padStart(2, "0")}</p><h3>{project.title}<span className={styles.titleArrow} aria-hidden="true">↗</span></h3><p>{project.text}</p></div>
                </ProjectMotionPreview> : <Link href={project.href} className={styles.projectLink} aria-label={`${project.title}の詳細を見る`}>
                  {project.image ? <div className={styles.topicImage} data-project-image style={{ "--source-ratio": project.ratio, aspectRatio: "fit" in project && project.fit === "contain" ? project.ratio : undefined } as React.CSSProperties} data-fit={"fit" in project ? project.fit : "cover"}><Image data-parallax="image" src={project.image} alt="" fill quality={90} style={project.href === "/works/master-thesis" ? { objectFit: "cover" } : undefined} sizes={index === 0 ? "(max-width: 600px) calc(100vw - 40px), (max-width: 899px) 46vw, (max-width: 1506px) 38vw, 540px" : "(max-width: 600px) calc(100vw - 40px), (max-width: 899px) 70vw, (max-width: 1506px) 34vw, 480px"} /></div> : <div className={styles.underwritingVisual} aria-hidden="true"><span>{project.visual ?? "PROJECT / FIELD NOTE"}</span><i /><i /><i /><b>{project.title}</b></div>}
                  <div className={styles.topicProjectCopy}><p className={styles.meta}>Project {String(index + 1).padStart(2, "0")}</p><h3>{project.title}<span className={styles.titleArrow} aria-hidden="true">↗</span></h3><p>{project.text}</p></div>
                </Link>}
              </article>
            ))}
          </ProjectGallery>
          {topic.id === "culture" && <YouTubeFeature videoId="AV41DNDRaMk" channelUrl="https://www.youtube.com/@vzwtim" uploadsHandle="vzwtim" />}
          <div className={styles.movingRule} aria-hidden="true" />
        </section>
      ))}
      <section className={styles.landscapeBridge} data-motion-section data-landscape-bridge aria-label="風景へ">
        <svg className={styles.bridgeTracks} viewBox="0 0 1440 420" preserveAspectRatio="none" aria-hidden="true">
          <path d="M-80 20H480Q640 20 720 170T960 300H1520" />
          <path d="M-80 80H400Q560 80 640 230T880 360H1520" />
          <path d="M-80 140H320Q480 140 560 290T800 410H1520" />
        </svg>
        <span className={styles.bridgeLabel}>BACK TO THE LANDSCAPE</span>
      </section>
    </main>
  );
}

