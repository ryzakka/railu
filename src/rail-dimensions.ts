export const maxCars=5;
export const locomotiveTiles=8;
export const carTiles=12;
export const trainLength=(cars:number)=>locomotiveTiles+cars*carTiles;
export const initialPlatformLength=48;
export const maxPlatformLength=trainLength(maxCars);
