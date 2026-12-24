// Fotogramas do MP4 a 24 fps. 16 = corte, 35 = contato no piso.
export const vid={
 release:458, sweep:667, takeoff:875, apex:1167,
 impact:1458, ring:1750, recover:2100, guard:2708, end:3000
} as const

// A trilha original continua em 3000 ms. Apenas o tempo de jogo muda.
export const duration=2000
export type Slot=1|2|3
