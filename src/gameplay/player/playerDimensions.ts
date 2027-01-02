/** Player capsule size, in metres. Kept free of Three.js and Rapier so save code can use it. */
export const PLAYER_RADIUS = 0.35;
/** Half the height of the capsule's straight section. Total height is 2 * (half + radius) = 1.6 m. */
export const PLAYER_HALF_HEIGHT = 0.45;
/** Height of the capsule centre above the ground when the player stands on it. */
export const PLAYER_CENTER_HEIGHT = PLAYER_HALF_HEIGHT + PLAYER_RADIUS;
