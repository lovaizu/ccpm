// The names of bell's tools, as the model calls them, which the tools and the holds name each other by.
export const END_TURN = "mcp__pair__end_turn";
export const NOT_ANSWER = "mcp__pair__not_answer";
export const STOP = "mcp__pair__stop";

// The tools whose call and result leave no row in the user's conversation: the model calls them only
// to hold, end its turn, or stop bell, which the user has no use to read.
export const QUIET_TOOLS: readonly string[] = [END_TURN, NOT_ANSWER, STOP];
