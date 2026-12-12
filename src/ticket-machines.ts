import type {Cell} from './passengers.ts';

export const machineTicketRate=1.5;

export function ticketMachineApproach(machine:Cell):Cell{
 return {x:machine.x,y:machine.y+1};
}
