// What pairbell keeps in `$.state`, so that a reload of the mod loses none of it.
export type PairBand = string[];

declare module "claude-code" {
  interface PluginState {
    pair: {
      isUp: boolean;
      isTurnRunning: boolean;
      heldPointId: string;
      isNotAnswered: boolean;
      band: PairBand;
    };
  }
}
