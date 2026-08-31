import pptxgen from "pptxgenjs";
import JSZip from "jszip";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const portfolioDir = path.resolve(here, "..");
const capturesDir = path.join(portfolioDir, "captures");
const outputPath = path.join(portfolioDir, "zodiac-event-wishket-portfolio.pptx");

const pptx = new pptxgen();
pptx.layout = "LAYOUT_WIDE";
pptx.author = "별자리 현장 참여형 이벤트 MVP";
pptx.company = "Wishket 제안 포트폴리오";
pptx.subject = "별자리 현장 참여형 이벤트 MVP 화면 소개";
pptx.title = "별자리 현장 참여형 이벤트 MVP";
pptx.lang = "ko-KR";
pptx.theme = {
  headFontFace: "Droid Sans",
  bodyFontFace: "Droid Sans",
  lang: "ko-KR",
};
pptx.defineSlideMaster({
  title: "NAVY",
  background: { color: "07112F" },
  objects: [
    { line: { x: 0.64, y: 7.17, w: 12.05, h: 0, line: { color: "3D4769", width: 0.5 } } },
  ],
  slideNumber: { x: 0.64, y: 7.2, w: 0.55, h: 0.18, color: "E5BC5B", fontFace: "Droid Sans", fontSize: 7, bold: true },
});
pptx.defineSlideMaster({
  title: "LIGHT",
  background: { color: "F3F5F9" },
  objects: [
    { line: { x: 0.64, y: 7.17, w: 12.05, h: 0, line: { color: "D7DCE6", width: 0.5 } } },
  ],
  slideNumber: { x: 0.64, y: 7.2, w: 0.55, h: 0.18, color: "9D7623", fontFace: "Droid Sans", fontSize: 7, bold: true },
});

const C = { navy:"07112F", navy2:"111D49", ink:"182140", gold:"E5BC5B", cream:"FFF9EA", muted:"AAB3CC", mint:"35B99A", blue:"5E72EB", light:"F3F5F9", white:"FFFFFF" };
const disclaimer = "본 화면과 콘텐츠는 프로젝트 이해를 돕기 위해 임의로 구성한 예시이며, 실제 구축 시 요구사항과 디자인에 따라 모두 변경 가능합니다.";
const cap = (name) => path.join(capturesDir, name);
const rect = (slide,x,y,w,h,fill,opts={}) => slide.addShape(pptx.ShapeType.roundRect,{x,y,w,h,rectRadius:opts.radius??0.08,fill:{color:fill,transparency:opts.transparency??0},line:{color:opts.line??fill,transparency:opts.lineTransparency??0,width:opts.width??0.6},shadow:opts.shadow?{type:"outer",color:"000000",opacity:0.2,blur:2,angle:45,distance:1}:undefined});
const text = (slide,value,x,y,w,h,opts={}) => slide.addText(value,{x,y,w,h,fontFace:"Droid Sans",fontSize:opts.size??16,color:opts.color??C.cream,bold:opts.bold??false,breakLine: false,margin:opts.margin??0,align:opts.align??"left",valign:opts.valign??"mid",fit:"shrink",bullet:opts.bullet,paraSpaceAfterPt:opts.paraSpaceAfterPt??0,transparency:opts.transparency??0,isTextBox:true});
const label = (slide,value,x,y,w=2.5,color=C.gold) => text(slide,value,x,y,w,0.22,{size:8.5,color,bold:true});
const title = (slide,value,x=0.64,y=0.55,w=11.8,size=29,color=C.cream) => text(slide,value,x,y,w,0.55,{size,color,bold:true});
const sub = (slide,value,x=0.64,y=1.15,w=11.8,color="C5CCE0") => text(slide,value,x,y,w,0.35,{size:12,color});
function footer(slide, n, light=false){
  text(slide,String(n).padStart(2,"0")+" / 12",0.64,7.2,0.65,0.16,{size:7,color:C.gold,bold:true});
  text(slide,disclaimer,1.46,7.19,11.15,0.18,{size:6.4,color:light?"778196":"8290B2"});
}
function starField(slide){
  const stars=[[.45,.4],[1.7,2.1],[3.25,.35],[4.6,5.9],[6.3,2.7],[7.8,.65],[9.2,4.8],[10.4,1.8],[11.8,5.9],[12.45,.85],[2.55,6.2],[8.55,6.55]];
  for(const [x,y] of stars) slide.addShape(pptx.ShapeType.ellipse,{x,y,w:.025,h:.025,fill:{color:C.gold,transparency:35},line:{color:C.gold,transparency:100}});
}
function addNavy(){ const s=pptx.addSlide("NAVY"); starField(s); return s; }
function addLight(){ return pptx.addSlide("LIGHT"); }
function pill(slide,value,x,y,w,light=false){ rect(slide,x,y,w,.3,light?"EAF0F8":"182449",{line:light?"CBD3E1":"5B5170",lineTransparency:15}); text(slide,value,x+.08,y+.02,w-.16,.25,{size:7.5,color:light?C.ink:C.gold,bold:true,align:"center"}); }
function imageFrame(slide,file,x,y,w,h,contain=true,light=false){
  rect(slide,x,y,w,h,light?C.white:"111B40",{line:light?C.white:"39446D",shadow:true});
  slide.addImage({path:file,x:x+.06,y:y+.06,sizing:{type:contain?"contain":"cover",w:w-.12,h:h-.12}});
}
function screenBand(slide,eyebrow,heading,chips,light=false){
  rect(slide,.24,.18,12.85,.98,light?"111B40":"09132F",{line:"7A673F"});
  label(slide,eyebrow,.48,.31,3.5);
  text(slide,heading,.48,.53,7.3,.42,{size:21,color:C.white,bold:true});
  const widths=chips.map((chip)=>Math.max(.9,chip.length*.1+.35));
  const gap=.1;
  const right=13.09;
  let x=right-widths.reduce((sum,w)=>sum+w,0)-gap*(chips.length-1);
  if(x<7.55) throw new Error(`Screen-band chips exceed reserved width: ${heading}`);
  chips.forEach((chip,index)=>{ pill(slide,"✦ "+chip,x,.5,widths[index],false); x+=widths[index]+gap; });
}

// 01 Cover
{
  const s=addNavy(); label(s,"WISHKET · PROPOSAL PORTFOLIO",.72,1.13,4.1);
  text(s,"별자리 현장 참여형",.72,1.65,7.2,.72,{size:44,bold:true});
  text(s,"이벤트 MVP",.72,2.38,6.3,.77,{size:47,bold:true,color:C.gold});
  text(s,"QR 한 번으로 참여부터 쿠폰 사용, 운영 집계까지 이어지는\n무가입 모바일 프로모션 경험",.75,3.32,6.5,.75,{size:15,color:"CBD1E2"});
  pill(s,"VISITOR",.76,4.48,1.05); pill(s,"STORE",1.93,4.48,.94); pill(s,"ADMIN",2.99,4.48,.95);
  s.addShape(pptx.ShapeType.ellipse,{x:8.03,y:1.02,w:4.1,h:4.1,fill:{color:C.navy2,transparency:45},line:{color:C.gold,transparency:35,width:1}});
  s.addShape(pptx.ShapeType.ellipse,{x:8.52,y:1.51,w:3.12,h:3.12,fill:{color:C.navy,transparency:100},line:{color:C.gold,transparency:70,width:.7}});
  s.addShape(pptx.ShapeType.ellipse,{x:9.12,y:2.11,w:1.92,h:1.92,fill:{color:C.navy,transparency:100},line:{color:C.gold,transparency:78,width:.6}});
  text(s,"✦",9.27,2.09,1.6,1.38,{size:58,color:C.gold,bold:true,align:"center"});
  text(s,"12",11.25,1.55,.48,.4,{size:21,bold:true}); text(s,"Z O D I A C",9.18,4.18,1.9,.24,{size:8,color:C.muted,bold:true,align:"center"}); footer(s,1);
}

// 02 Roles
{
  const s=addNavy(); label(s,"PROJECT OVERVIEW",.64,.44); title(s,"현장에서 시작해, 성과 데이터로 끝나는 경험",.64,.67); sub(s,"앱 설치와 회원가입 없이 QR 스캔만으로 참여하는 모바일 웹 MVP입니다.",.64,1.23);
  const cards=[{x:.64,c:C.gold,n:"01",i:"✦",h:"방문객",p:"별자리 선택 · 소원 응모\n결과 카드 저장 · 쿠폰 발급"},{x:4.48,c:"60D8BD",n:"02",i:"⌁",h:"매장 직원",p:"PIN 인증 · 쿠폰 확인\n중복 차단 · 최근 처리 이력"},{x:8.32,c:"8292FF",n:"03",i:"▥",h:"운영 관리자",p:"기간별 KPI · 참여 분석\n매장 집계 · CSV 내보내기\n(운영 확장 제안)"}];
  for(const a of cards){ rect(s,a.x,1.83,3.48,3.65,"152044",{line:"3C4667"}); text(s,a.n,a.x+.25,2.05,.5,.22,{size:8,color:a.c,bold:true}); rect(s,a.x+.25,2.62,.72,.72,"252E52",{line:"252E52"}); text(s,a.i,a.x+.25,2.64,.72,.64,{size:25,color:a.c,align:"center",bold:true}); text(s,a.h,a.x+.25,3.55,2.7,.4,{size:21,bold:true}); text(s,a.p,a.x+.25,4.05,2.85,1.0,{size:11,color:"C8CEE0"}); }
  text(s,"현장 운영 원칙",.64,5.82,1.45,.28,{size:10,bold:true}); pill(s,"QR ONLY",2.22,5.8,.95); pill(s,"NO APP",3.28,5.8,.9); pill(s,"NO SIGN-UP",4.29,5.8,1.15); pill(s,"UNMANNED FLOW",5.55,5.8,1.48); footer(s,2);
}

// 03 Journey
{
  const s=addNavy(); label(s,"END-TO-END JOURNEY",.64,.44); title(s,"이용자가 혼자서 끝까지 완주하는 7단계",.64,.67); sub(s,"각 화면은 다음 행동을 하나만 명확히 보여 주고, 발급된 혜택은 매장 사용까지 연결됩니다.",.64,1.23);
  const steps=[["현장 QR","별자리별 진입","⌁"],["별자리·소원","40자 이내 입력","✦"],["동의·응모","필수 동의 확인","✓"],["결과 카드","자동 이미지 생성","▣"],["쿠폰 발급","고유 코드·QR","◇"],["매장 사용","직원 확인 처리","●"],["운영 집계","성과 데이터 확인","▥"]];
  steps.forEach((a,i)=>{ const x=.45+i*1.82; rect(s,x,2.05,1.48,2.12,"152044",{line:"3C4667"}); text(s,String(i+1).padStart(2,"0"),x+.14,2.2,.3,.2,{size:7,color:C.gold,bold:true}); text(s,a[2],x+.43,2.55,.62,.58,{size:25,color:C.gold,align:"center"}); text(s,a[0],x+.1,3.27,1.28,.3,{size:10.5,bold:true,align:"center"}); text(s,a[1],x+.1,3.62,1.28,.24,{size:7.8,color:"AEB7D0",align:"center"}); if(i<6) text(s,"→",x+1.5,2.95,.3,.25,{size:13,color:C.gold,align:"center"}); });
  rect(s,.64,4.65,12.05,.7,"191E42",{line:"77633D"}); text(s,"무인 완주 UX",.88,4.84,1.35,.25,{size:10,color:C.gold,bold:true}); text(s,"입력 예시, 진행 상태, 오류 복구와 다음 행동을 화면 안에서 안내합니다.",2.45,4.84,8.2,.25,{size:10,color:"CBD1E1"}); footer(s,3);
}

// 04-07 Screenshot-led mobile slides
const mobileSlides=[
  [4,"01 · QR ENTRY","12개의 별자리, 서로 다른 시작점",["별자리 현장 QR 12종","진입 애니메이션","추가 스팟 확장"],"landing-mobile.png","FOCUS · 별자리별 현장 QR"],
  [5,"02 · WISH & CONSENT","읽고, 적고, 바로 참여합니다",["한글 소원 40자","필수 동의 검증","무인 진행 안내"],"wish-mobile.png","FOCUS · 소원 입력과 필수 동의"],
  [6,"03 · RESULT CARD","나의 소원이 한 장의 카드로",["한글 줄바꿈","별자리·소원 합성","날짜·시간 표시"],"result-mobile.png","FOCUS · 자동 생성 결과 카드"],
  [7,"04 · COUPON","QR과 코드, 두 가지 확인 방식",["예측 어려운 코드","QR + 수기 입력","1인 1회 사용"],"coupon-mobile.png","FOCUS · QR과 전체 쿠폰 코드"],
];
for(const [n,eye,heading,chips,file,focus] of mobileSlides){
  const s=addNavy(); screenBand(s,eye,heading,chips);
  imageFrame(s,cap(file),.24,1.3,2.85,5.62,true); text(s,"전체 화면",.42,1.49,.85,.24,{size:7,color:C.gold,bold:true,align:"center"});
  imageFrame(s,cap(file),3.24,1.3,9.85,5.62,false); rect(s,3.42,1.47,2.4,.28,"09132F",{line:"09132F",transparency:8}); text(s,focus,3.53,1.5,2.18,.21,{size:7,color:C.gold,bold:true,align:"center"}); footer(s,n);
}

// 08 Store
{
  const s=addLight(); imageFrame(s,cap("store-login.png"),.24,.24,3.15,6.62,false,true); imageFrame(s,cap("store-console.png"),3.52,.24,5.95,6.62,false,true);
  rect(s,9.62,.6,3.42,5.94,"101A3E",{line:"2D385D",shadow:true}); label(s,"05 · STORE WORKFLOW",9.96,.91,2.4); text(s,"교대 직원도 빠르게,\n중복 사용은 확실하게",9.96,1.27,2.75,.78,{size:21,bold:true});
  const bullets=["매장별 링크 + 직원 PIN","STAR-XXXX-XXXX 입력 도움","DB 검증으로 중복 사용 차단","최근 20건 처리 이력"];
  bullets.forEach((v,i)=>{ text(s,"✦",9.96,2.29+i*.42,.22,.22,{size:9,color:C.gold,bold:true}); text(s,v,10.24,2.27+i*.42,2.45,.27,{size:9.2}); });
  rect(s,9.94,4.17,2.75,1.32,"292C47",{line:"705E3C"}); text(s,"PUBLIC DEMO",10.1,4.3,1.3,.2,{size:7,color:C.gold,bold:true}); text(s,"https://zodiac.devfor.link/\nstore/seoul-garden",10.1,4.58,2.35,.43,{size:8}); text(s,"PIN 261112",10.1,5.07,1.6,.24,{size:10,bold:true}); footer(s,8,true);
}

// 09 Admin KPI
{
  const s=addLight(); imageFrame(s,cap("admin-dashboard.png"),.2,.2,12.9,6.7,false,true);
  rect(s,9.65,.88,3.1,5.3,"09112F",{line:"293454",shadow:true}); label(s,"06 · ADMIN KPI",9.97,1.16,2.1); text(s,"행사 성과를\n기간별 숫자로",9.97,1.49,2.4,.76,{size:22,bold:true});
  ["시작일·종료일 직접 지정","참여 · 발급 · 사용 · 잔여","운영 중 새로고침 조회"].forEach((v,i)=>{ text(s,"✦",9.97,2.58+i*.4,.2,.2,{size:8,color:C.gold,bold:true}); text(s,v,10.22,2.56+i*.4,2.22,.25,{size:8.8}); });
  rect(s,9.96,3.95,2.49,1.63,C.gold,{line:C.gold}); text(s,"PUBLIC DEMO",10.12,4.08,1.25,.18,{size:7,color:C.ink,bold:true}); text(s,"https://zodiac.devfor.link/admin",10.12,4.34,2.05,.31,{size:7.6,color:C.ink}); text(s,"admin@zodiac-event.local",10.12,4.72,2.05,.23,{size:8,color:C.ink,bold:true}); text(s,"StarDemo2026!",10.12,5.05,1.75,.23,{size:9,color:C.ink,bold:true}); footer(s,9,true);
}

// 10 Admin analysis
{
  const s=addLight(); screenBand(s,"07 · ADMIN ANALYSIS","어떤 별자리와 시간대가 반응했는지",["별자리별 도넛","시간대별 4개 흐름","매장별 사용","CSV · 운영 확장 제안"],true);
  imageFrame(s,cap("admin-dashboard.png"),.24,1.3,8.95,5.62,true,true); text(s,"전체 운영 현황 화면",.43,1.5,1.25,.22,{size:7,color:C.gold,bold:true});
  imageFrame(s,cap("admin-charts.png"),9.34,1.3,3.75,3.6,false,true); imageFrame(s,cap("admin-charts.png"),9.34,5.02,3.75,1.9,false,true); text(s,"FOCUS · 전환 흐름 / 매장 집계",9.58,1.5,2.2,.22,{size:7,color:C.gold,bold:true}); footer(s,10,true);
}

// 11 Security
{
  const s=addNavy(); label(s,"SECURITY BY DESIGN",.64,.44); title(s,"발급과 사용의 신뢰성을 서버에서 지킵니다",.64,.67); sub(s,"화면 표시만 믿지 않고, 중요한 판단은 API·DB에서 다시 검증합니다.",.64,1.23);
  const items=[["서버 검증","요청 형식과 권한을 서버에서 재확인"],["서명 세션","위·변조를 확인하는 방문자·관리자 세션"],["비밀정보 해시","매장 PIN·관리자 비밀번호 bcrypt 적용"],["Origin 검증","매장·관리자 로그인과 쿠폰 사용 POST의 허용 출처 확인"],["중복 방지","DB 유일 제약·트랜잭션으로 1회 사용 보장"],["데이터 최소화","MVP 목적에 필요한 정보만 수집·보관"]];
  items.forEach((a,i)=>{const col=i%3,row=Math.floor(i/3),x=.64+col*4.08,y=1.75+row*1.5; rect(s,x,y,3.84,1.28,"152044",{line:"3C4667"}); text(s,String(i+1).padStart(2,"0"),x+.2,y+.17,.3,.18,{size:7,color:C.gold,bold:true}); text(s,a[0],x+.2,y+.42,3.2,.3,{size:14,bold:true}); text(s,a[1],x+.2,y+.79,3.32,.35,{size:8.3,color:"B8C0D7"}); });
  rect(s,.64,4.94,12.05,.72,"191E42",{line:"77633D"}); text(s,"운영 구축 제안 범위",.87,5.13,1.55,.22,{size:9.5,color:C.gold,bold:true}); text(s,"개인정보 저장 시 암호화 · 행사 종료 후 보존기간에 따른 자동 파기",2.55,5.03,6.7,.22,{size:9}); text(s,"MVP 구현 완료 항목이 아닌, 운영 환경 전환 시 적용할 범위입니다.",2.55,5.3,6.7,.18,{size:7,color:"AEB7CE"}); footer(s,11);
}

// 12 Operations
{
  const s=addNavy(); label(s,"OPERATIONS & HANDOFF",.64,.44); title(s,"오픈 가능한 상태와 인계 기준을 명확하게",.64,.67); sub(s,"현재 데모 구조를 바탕으로 운영 트래픽과 담당자 환경에 맞춰 단계적으로 확장합니다.",.64,1.23);
  const cards=[{x:.64,k:"CURRENT MVP",h:"현재 데모 운영 구조",nodes:["TRAEFIK","DOCKER APP","POSTGRESQL\n+ OBJECT STORAGE"],bul:["단일 애플리케이션 컨테이너","도메인 라우팅 · Rate limit · 헬스체크","실제 화면으로 전체 동선 검증"]},{x:6.75,k:"PRODUCTION PROPOSAL",h:"운영 전환 제안",nodes:["AWS","MANAGED DB\n+ STORAGE","HORIZONTAL\nSCALING"],bul:["부하 테스트 기준으로 인스턴스 산정","모니터링·백업·장애 대응 체계","50일 운영 후 데이터 이관·파기"]}];
  for(const a of cards){ rect(s,a.x,1.72,5.94,3.77,"152044",{line:"3C4667"}); label(s,a.k,a.x+.25,1.95,2.6); text(s,a.h,a.x+.25,2.24,4.8,.34,{size:17,bold:true}); rect(s,a.x+.25,2.8,5.44,.95,"0A122F",{line:"0A122F"}); a.nodes.forEach((v,i)=>{const nx=a.x+.47+i*1.73; rect(s,nx,3.02,1.43,.5,"111A38",{line:"76633D"}); text(s,v,nx+.05,3.05,1.33,.42,{size:6.8,bold:true,align:"center"}); if(i<2) text(s,"→",nx+1.43,3.12,.28,.2,{size:10,color:C.gold,align:"center"});}); a.bul.forEach((v,i)=>{text(s,"•",a.x+.35,4.0+i*.35,.18,.2,{size:10,color:C.gold}); text(s,v,a.x+.61,3.98+i*.35,4.75,.23,{size:8.5,color:"BEC6DA"});}); }
  text(s,"완료 기준",.64,5.86,1.0,.25,{size:10,color:C.gold,bold:true}); let x=1.75; for(const v of ["방문객 무인 완주","쿠폰 중복 사용 차단","기간·매장별 집계","소스·DB·운영 문서 인계"]){pill(s,v,x,5.82,1.8);x+=1.93;} footer(s,12);
}

async function normalizeAndValidatePackage(){
  const zip=await JSZip.loadAsync(await fs.readFile(outputPath));
  const contentTypesFile=zip.file("[Content_Types].xml");
  if(!contentTypesFile) throw new Error("Missing [Content_Types].xml");
  let contentTypes=await contentTypesFile.async("string");
  contentTypes=contentTypes.replace(/<Override\s+PartName="\/ppt\/slideMasters\/([^"]+)"\s+ContentType="[^"]+"\s*\/>/g,(entry,file)=>zip.file(`ppt/slideMasters/${file}`)?entry:"");
  zip.file("[Content_Types].xml",contentTypes);
  await fs.writeFile(outputPath,await zip.generateAsync({type:"nodebuffer",compression:"DEFLATE",compressionOptions:{level:9}}));

  const checked=await JSZip.loadAsync(await fs.readFile(outputPath));
  const checkedTypes=await checked.file("[Content_Types].xml").async("string");
  const overrides=[...checkedTypes.matchAll(/<Override\s+PartName="\/([^"]+)"/g)].map((match)=>match[1]);
  const missing=overrides.filter((part)=>!checked.file(part));
  if(missing.length) throw new Error(`Content type overrides reference missing parts: ${missing.join(", ")}`);

  const slideFiles=Object.keys(checked.files).filter((name)=>/^ppt\/slides\/slide\d+\.xml$/.test(name));
  if(slideFiles.length!==12) throw new Error(`Expected 12 slides, found ${slideFiles.length}`);
  const maxX=12192000;
  const maxY=6858000;
  for(const slideFile of slideFiles){
    const xml=await checked.file(slideFile).async("string");
    const transforms=[...xml.matchAll(/<a:xfrm[^>]*>[\s\S]*?<a:off x="(-?\d+)" y="(-?\d+)"\/><a:ext cx="(\d+)" cy="(\d+)"\/>[\s\S]*?<\/a:xfrm>/g)];
    for(const match of transforms){
      const [x,y,w,h]=match.slice(1).map(Number);
      if(x<0||y<0||x+w>maxX||y+h>maxY) throw new Error(`${slideFile} object outside slide bounds: x=${x}, y=${y}, w=${w}, h=${h}`);
    }
    if(!xml.includes(disclaimer)) throw new Error(`${slideFile} is missing editable disclaimer text`);
    if((xml.match(/<a:t>/g)||[]).length<2) throw new Error(`${slideFile} lacks editable text runs`);
  }
}

await pptx.writeFile({ fileName: outputPath });
await normalizeAndValidatePackage();
console.log(`Wrote and validated ${outputPath}`);
