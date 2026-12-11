"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import useWheelRail from "@/hooks/useWheelRail";
import films from "@/data/films.json";
import styles from "@/app/refresh.module.css";
interface YouTubeFeatureProps { videoId:string; title?:string; channelUrl:string; uploadsHandle:string; }
export default function YouTubeFeature({videoId,channelUrl,uploadsHandle,title="旧街道を、自転車でたどる。"}:YouTubeFeatureProps) {
 const [activeId,setActiveId]=useState<string | null>(null);
 const rail = useWheelRail<HTMLDivElement>();
 const selection=[...films].sort((a,b)=>Number(b.id===videoId)-Number(a.id===videoId));
 return <section className={styles.videoFeature} aria-labelledby="video-feature-title" data-reveal="copy">
  <header className={styles.videoFeatureHeader}><div><p className={styles.meta}>YouTube / Video journal</p><h3 id="video-feature-title">旧街道めぐり</h3><p className={styles.roadJourneyDescription}>昔の道をトレースし、自転車で宿場から宿場へ。時には山道で自転車を担ぎながら、街の変化や道沿いの暮らし、寄り道の風景を映像に残しています。</p></div><Link href="https://tokyo-time-map.babachan.workers.dev/?cycling=1#roads" target="_blank" rel="noopener noreferrer" className={styles.roadJourneyLink}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/><path d="m6 12 5-4 5 5 3-3"/></svg><span>走った街道を地図で見る</span></Link></header>
  <div ref={rail} className={styles.videoRail} data-lenis-prevent role="region" tabIndex={0} aria-label="動画セレクション">{selection.map((film,index)=><article className={styles.videoCard} key={film.id}>
   <div className={styles.videoFrame}>{activeId===film.id?<iframe key={film.id} src={`https://www.youtube-nocookie.com/embed/${film.id}?start=2&rel=0&autoplay=1`} title={film.id===videoId?title:film.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen loading="lazy"/>:<button type="button" className={styles.filmPlay} onClick={()=>setActiveId(film.id)} aria-label={`${film.title}を再生`}><Image src={film.thumbnail} alt="" fill quality={90} sizes="(max-width:760px) 90vw, 512px"/><span aria-hidden="true">▶</span><span className={styles.filmPlayLabel}>このページで再生</span></button>}</div>
   <div className={styles.videoCardCopy}><span>{String(index+1).padStart(2,'0')} / Field film</span><h4>{film.title}</h4><Link href={`https://www.youtube.com/watch?v=${film.id}`} target="_blank" rel="noopener noreferrer" className={styles.filmExternal}>YouTubeで見る ↗</Link></div>
  </article>)}<article className={styles.videoCard}><div className={styles.videoFrame}><Link className={styles.channelPreview} href={channelUrl} target="_blank" rel="noopener noreferrer"><Image src="/images/trip_tokaido_2.jpg" alt="" fill sizes="(max-width:760px) 90vw, 512px"/><span>@{uploadsHandle} の映像を見る</span></Link></div><div className={styles.videoCardCopy}><span>More / Channel</span><h4>ほかの街道の記録へ</h4></div></article></div>
  <Link className={styles.youtubeLink} href={channelUrl} target="_blank" rel="noopener noreferrer">@{uploadsHandle} のチャンネルへ ↗</Link>
 </section>;
}
