// What bell keeps in `$.state`, so that a reload of the mod loses none of it.
export type PairBand = string[];

declare module "claude-code" {
  interface PluginState {
    pair: {
      isUp: boolean;
      isTurnRunning: boolean;
      heldPointId: string;
      shownPointId: string;
      isNotAnswered: boolean;
      band: PairBand;
    };
  }
}
