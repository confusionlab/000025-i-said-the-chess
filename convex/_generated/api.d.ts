/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as assets from "../assets.js";
import type * as boards from "../boards.js";
import type * as effects from "../effects.js";
import type * as featureFlags from "../featureFlags.js";
import type * as gameStates from "../gameStates.js";
import type * as pieces from "../pieces.js";
import type * as seedEffects from "../seedEffects.js";
import type * as seedPieces from "../seedPieces.js";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  assets: typeof assets;
  boards: typeof boards;
  effects: typeof effects;
  featureFlags: typeof featureFlags;
  gameStates: typeof gameStates;
  pieces: typeof pieces;
  seedEffects: typeof seedEffects;
  seedPieces: typeof seedPieces;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
