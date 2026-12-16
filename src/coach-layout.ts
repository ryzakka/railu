// Source pixels at 4x. Both the offline art build and the in-game lights
// use this list. Economy glass belongs to the separate painted source.
export const coachWindows={
  business:7,executive:6,dining:5,commuter:9,highspeed_middle:10,sleeper:6,
  baggage:2,airport_express:7,double_deck:8,heritage_wood:9,metro_middle:8,
  tram_middle:7,panorama_observation:4,dome_lounge:5,postal_express:3,
 };
export const transitDoors:Readonly<Record<string,readonly number[]>>={
 commuter:[332],metro_middle:[158,504],tram_middle:[254,433],
};
