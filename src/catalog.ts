export const decorations={
 flowerBox:{w:2,h:1,cost:85,name:['Kotak bunga','Flower box'],looks:[['Aster putih','White daisies'],['Bugenvil','Bougainvillea']]},
 stationFountain:{w:2,h:2,cost:260,name:['Air mancur','Fountain'],looks:[['Batu alam','Limestone'],['Mozaik biru','Blue mosaic']]},
 stationBunting:{w:2,h:1,cost:90,name:['Umbul-umbul','Bunting'],looks:[['Warna-warni','Multicolour'],['Merah putih','Red and white']]},
 heritageDisplay:{w:2,h:1,cost:180,name:['Miniatur lokomotif','Locomotive display'],looks:[]},
 luggageTrolley:{w:2,h:1,cost:75,name:['Troli bagasi pajangan','Luggage trolley display'],looks:[['Dengan koper','Loaded'],['Kosong','Empty']]},
 suitcaseDisplay:{w:1,h:1,cost:40,name:['Koper pajangan','Suitcase display'],looks:[['Biru','Blue'],['Cokelat','Brown'],['Merah','Red']]},
} as const;
export const isDecoration=(kind:string):kind is keyof typeof decorations=>Object.hasOwn(decorations,kind);

export const catalog={floor:{w:1,h:1,cost:10},bench:{w:2,h:1,cost:80},lamp:{w:1,h:1,cost:120},cafe:{w:3,h:2,cost:450},ticket:{w:3,h:2,cost:350},ticketMachine:{w:1,h:1,cost:450},ticketGate:{w:2,h:1,cost:220},market:{w:3,h:2,cost:500},restaurant:{w:4,h:2,cost:700},bakery:{w:3,h:2,cost:550},flower:{w:2,h:2,cost:450},souvenir:{w:3,h:2,cost:500},news:{w:2,h:2,cost:350},toilet:{w:2,h:2,cost:250},bin:{w:1,h:1,cost:60},floorA:{w:1,h:1,cost:10},floorB:{w:1,h:1,cost:10},floorPaving:{w:1,h:1,cost:10},partitionH:{w:1,h:1,cost:35},partitionV:{w:1,h:1,cost:35},glassH:{w:1,h:1,cost:50},glassV:{w:1,h:1,cost:50},pillar:{w:1,h:1,cost:80},wallH:{w:1,h:1,cost:70},wallV:{w:1,h:1,cost:70},doorway:{w:2,h:1,cost:100},shopModule:{w:1,h:2,cost:150},infoDesk:{w:2,h:2,cost:300},platformBoard:{w:4,h:1,cost:180},informationKiosk:{w:1,h:1,cost:250},staffRest:{w:2,h:1,cost:180},diningTable:{w:2,h:1,cost:160},premiumBench:{w:2,h:1,cost:220},waitingSeat:{w:1,h:1,cost:55},waitingSeatRow:{w:3,h:1,cost:145},planter:{w:2,h:1,cost:65},queueBarrier:{w:1,h:1,cost:30},clockPole:{w:1,h:1,cost:90},lockerSmall:{w:1,h:1,cost:75},lockerDecor:{w:2,h:1,cost:120},lockerLarge:{w:3,h:1,cost:175},recyclingDecor:{w:2,h:1,cost:100},vendingDecor:{w:1,h:1,cost:110},atm:{w:1,h:1,cost:280},prayerRoom:{w:2,h:2,cost:320},clinic:{w:2,h:2,cost:380},lounge:{w:2,h:2,cost:320},securityPost:{w:2,h:2,cost:260},dispatchDesk:{w:2,h:2,cost:300},workshopDesk:{w:2,h:2,cost:350},...decorations} as const;
export type Kind=keyof typeof catalog;
export type LockerKind='lockerSmall'|'lockerDecor'|'lockerLarge';
export const isLocker=(kind:string):kind is LockerKind=>kind==='lockerSmall'||kind==='lockerDecor'||kind==='lockerLarge';
export const isWaitingSeat=(kind:string)=>kind==='waitingSeat'||kind==='waitingSeatRow';
export const isFloor=(kind:string)=>['floor','floorA','floorB','floorPaving'].includes(kind);
export const isStructure=(kind:string)=>['partitionH','partitionV','glassH','glassV','pillar','wallH','wallV'].includes(kind);
export const footprint=(kind:string)=>Object.hasOwn(catalog,kind)?catalog[kind as Kind]:{w:1,h:1};

export const isSubgrid=(kind:string)=>["bench","lamp","bin","staffRest","diningTable","premiumBench"].includes(kind);
export const isPassable=(kind:string)=>isFloor(kind)||kind==="doorway"||kind==="ticketGate";
export function cells(kind:string,x:number,y:number){const a=footprint(kind);const result:{x:number,y:number}[]=[];for(let j=Math.floor(y);j<Math.ceil(y+a.h);j++)for(let i=Math.floor(x);i<Math.ceil(x+a.w);i++)result.push({x:i,y:j});return result;}
