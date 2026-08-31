import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import pngjs from "pngjs";

const { PNG } = pngjs;
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const portfolioDir = path.resolve(scriptDir, "..");
const renderedDir = path.join(portfolioDir, "rendered");
const outputPath = path.join(portfolioDir, "contact-sheet.png");
const slideNames = Array.from({ length: 12 }, (_, index) => `slide-${String(index + 1).padStart(2, "0")}.png`);
const canvas = new PNG({ width: 1600, height: 900 });
const colors = { background:[7,17,47,255], card:[17,29,73,255], border:[61,71,105,255], gold:[229,188,91,255], badge:[9,19,47,255], shadow:[0,0,0,80] };
const digits = {
  "0":["111","101","101","101","111"], "1":["010","110","010","010","111"],
  "2":["111","001","111","100","111"], "3":["111","001","111","001","111"],
  "4":["101","101","111","001","001"], "5":["111","100","111","001","111"],
  "6":["111","100","111","101","111"], "7":["111","001","010","010","010"],
  "8":["111","101","111","101","111"], "9":["111","101","111","001","111"],
};

function setPixel(image,x,y,rgba){
  if(x<0||y<0||x>=image.width||y>=image.height)return;
  const i=(image.width*y+x)<<2,a=rgba[3]/255;
  image.data[i]=Math.round(rgba[0]*a+image.data[i]*(1-a)); image.data[i+1]=Math.round(rgba[1]*a+image.data[i+1]*(1-a)); image.data[i+2]=Math.round(rgba[2]*a+image.data[i+2]*(1-a)); image.data[i+3]=255;
}
function fillRect(image,x,y,w,h,color){for(let yy=y;yy<y+h;yy+=1)for(let xx=x;xx<x+w;xx+=1)setPixel(image,xx,yy,color);}
function strokeRect(image,x,y,w,h,color,t=1){fillRect(image,x,y,w,t,color);fillRect(image,x,y+h-t,w,t,color);fillRect(image,x,y,t,h,color);fillRect(image,x+w-t,y,t,h,color);}
function drawNumber(image,value,x,y){const scale=3;[...value].forEach((digit,di)=>digits[digit].forEach((row,ri)=>[...row].forEach((pixel,ci)=>{if(pixel==="1")fillRect(image,x+di*14+ci*scale,y+ri*scale,scale,scale,colors.gold);})));}
function drawScaled(source,target,targetX,targetY,targetWidth,targetHeight){
  for(let y=0;y<targetHeight;y+=1){const sy=Math.min(source.height-1,Math.floor(y*source.height/targetHeight));for(let x=0;x<targetWidth;x+=1){const sx=Math.min(source.width-1,Math.floor(x*source.width/targetWidth));const si=(source.width*sy+sx)<<2,ti=(target.width*(targetY+y)+targetX+x)<<2;source.data.copy(target.data,ti,si,si+4);}}
}

fillRect(canvas,0,0,canvas.width,canvas.height,colors.background);
for(const [index,name] of slideNames.entries()){
  const source=PNG.sync.read(await fs.readFile(path.join(renderedDir,name)));
  if(source.width!==1600||source.height!==900)throw new Error(`${name} must be 1600x900`);
  const cardX=20+(index%4)*394,cardY=20+Math.floor(index/4)*292;
  fillRect(canvas,cardX+5,cardY+7,376,274,colors.shadow); fillRect(canvas,cardX,cardY,376,274,colors.card); strokeRect(canvas,cardX,cardY,376,274,colors.border,2); fillRect(canvas,cardX,cardY,376,3,colors.gold);
  fillRect(canvas,cardX+12,cardY+10,42,22,colors.badge); strokeRect(canvas,cardX+12,cardY+10,42,22,colors.gold); drawNumber(canvas,String(index+1).padStart(2,"0"),cardX+20,cardY+14);
  drawScaled(source,canvas,cardX+12,cardY+42,352,198); strokeRect(canvas,cardX+11,cardY+41,354,200,colors.border);
}
const output=PNG.sync.write(canvas,{colorType:6});
await fs.writeFile(outputPath,output);
console.log(`Wrote ${outputPath} (${output.length} bytes, 1600x900, 4x3)`);
