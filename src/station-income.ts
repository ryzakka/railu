export type StationIncome=
 | {kind:'arrival'|'contract'|'transit';lane:number;amount:number}
 | {kind:'shop';shopId:number;amount:number;margin:number}
 | {kind:'grant';amount:number};

export type IncomeListener=(event:StationIncome)=>void;
