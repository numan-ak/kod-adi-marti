// Meydanın yerel ekseni: u kıyı boyunca doğuya, v karaya doğru
export const O = [40, 181.5], TH = -.208; const c = Math.cos(.208), s = Math.sin(.208);
export const toW = (u, v) => [O[0] + u * c - v * s, O[1] + u * s + v * c];
export const toL = (x, z) => { x -= O[0]; z -= O[1]; return [x * c + z * s, -x * s + z * c]; };
export const inPlaza = (x, z, m = 0) => { const [u, v] = toL(x, z); return u > -78 - m && u < 128 + m && v > -6 - m && v < 82 + m || u > 120 && u < 170 + m && v > 32 - m && v < 62 + m || u > -128 && u < -40 && v > 22 && v < 112; };
