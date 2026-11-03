"use client";
import { useEffect,useState } from "react";
import type { Lang } from "@/lib/i18n";
const sections=[
  {id:"portfolio-overview",vi:"Tổng quan",en:"Overview"},
  {id:"portfolio-performance",vi:"Hiệu suất",en:"Performance"},
  {id:"portfolio-holdings",vi:"Nắm giữ",en:"Holdings"},
  {id:"portfolio-risk",vi:"Rủi ro",en:"Risk"},
  {id:"portfolio-cashflows",vi:"Dòng vốn",en:"Cash flows"},
  {id:"client-monthly-reports",vi:"Báo cáo",en:"Reports"},
];
export function ClientPortfolioNav({lang}:{lang:Lang}) {
  const [active,setActive]=useState(sections[0].id);
  useEffect(()=>{
    let frame=0;
    const update=()=>{frame=0;let current=sections[0].id;for(const section of sections){const element=document.getElementById(section.id);if(element&&element.getBoundingClientRect().top<=160)current=section.id;}setActive(current);};
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};update();window.addEventListener("scroll",schedule,{passive:true});
    return()=>{window.removeEventListener("scroll",schedule);cancelAnimationFrame(frame);};
  },[]);
  return <nav className="client-section-nav" aria-label={lang==="vi"?"Các phần danh mục":"Portfolio sections"}>
    {sections.map(section=><a key={section.id} href={`#${section.id}`} className={active===section.id?"active":""} aria-current={active===section.id?"location":undefined}>{lang==="vi"?section.vi:section.en}</a>)}
  </nav>;
}
