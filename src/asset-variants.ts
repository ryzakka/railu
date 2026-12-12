import {decorations} from './catalog.ts';

export const variants:Record<string,readonly string[]>={"doorway":["door_glass_double_open","door_service_shutter_open"],"floorB":["floor_limestone_03","floor_slate_03"],"lounge":["bench_padded_red"],"bench": ["bench_wood_long", "bench_metal", "bench_padded_red", "bench_padded_green"], "premiumBench": ["bench_padded_red", "bench_padded_green"], "lamp": ["lamp_double_on", "lamp_modern_on", "lamp_globe_on"], "bin": ["bin_metal", "bin_brown", "bin_blue", "bin_green"], "diningTable": ["cafe_table_green", "cafe_table_wood"], "staffRest": ["bench_padded_red", "bench_padded_green"], "floor": ["floor_limestone_02", "floor_limestone_03", "floor_limestone_04", "floor_oak_01", "floor_oak_02", "floor_slate_01", "floor_slate_02", "floor_slate_03"], "floorA": ["floor_terracotta_02", "floor_terracotta_03"], "wallH": ["wall_brick_green", "wall_plaster_green", "wall_pilaster"], "planter": ["plant_small", "plant_medium", "plant_large"], "queueBarrier": ["queue_rope_middle", "railing_middle"], "clockPole": ["clock_pole"], "vendingDecor": ["vending_snacks"]};
export const waitingSeatLooks=[['Biru','Blue'],['Hijau','Green'],['Merah','Red']] as const;
variants.waitingSeat=variants.waitingSeatRow=waitingSeatLooks.slice(1).map(([,label])=>label);
for(const [kind,decoration] of Object.entries(decorations)){
 if(decoration.looks.length>1)variants[kind]=decoration.looks.slice(1).map(([,label])=>label);
}
export function variantKey(kind:string,index?:number){return Number.isInteger(index)&&index!>0&&index!<=(variants[kind]?.length??0)?`variant_${kind}_${index}`:kind;}
export function moduleSide(index:number,count:number){return count<=1?"right":index===0?"left":index===count-1?"right":"middle";}
export function passengerPose(appearance:string,kind:string,walking:boolean,seated:boolean,phase:string,id:number){if(walking){if(/traveler|backpacker|tourist|parent|photographer/.test(appearance)&&kind!=="visitor")return id%2?"carry":"trolley";return "walk";}return seated?"sit":phase==="ticket"||phase==="shop"?"queue":"idle";}
