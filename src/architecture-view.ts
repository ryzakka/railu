import {parcels} from './progression.ts';
export type RoofSection={x:number;y:number;w:number;h:number;main?:boolean};
/** The original concourse and purchased side annexes; north parcels remain open plazas. */
export function roofSections(land:readonly number[]):RoofSection[]{return [{x:18,y:9,w:48,h:12,main:true},...[...new Set(land)].filter(i=>Number.isInteger(i)&&i>=0&&i<4).sort().map(i=>({...parcels[i]}))];}
const palettes=[{top:0x9b7255,front:0x79523c,edge:0x503f33,highlight:0xc0976e,trim:0xc9b48a},{top:0x657e77,front:0x4c6561,edge:0x344a47,highlight:0x93aaa1,trim:0xc8bea1},{top:0xa39770,front:0x807456,edge:0x524c3e,highlight:0xc6b992,trim:0xd6c395},{top:0x778e86,front:0x536e67,edge:0x394e49,highlight:0xa9bdb0,trim:0xd3c6a7},{top:0xa4b5b7,front:0x7d9398,edge:0x4e676c,highlight:0xd3dfe0,trim:0xc3cfd0},{top:0x8daeb6,front:0x527982,edge:0x36565e,highlight:0xc0e1e3,trim:0x9ad7dc}];
export function roofPalette(level:number){return palettes[Math.max(0,Math.min(5,Math.trunc(level)-1))]??palettes[0];}
