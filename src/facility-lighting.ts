import {variantKey} from './asset-variants.ts';

export function standingLampShowsGlow(night:number,effects:boolean){
 return effects&&night>.04;
}

export function standingLampTexture(level:number,variant:number|undefined,lit:boolean){
 const key='theme'+level+'_'+variantKey('lamp',variant);
 return lit?key:key+'_off';
}
