import type { MDXComponents } from "mdx/types";
import { Claim } from "@/components/education/claim";
import { Quiz } from "@/components/education/quiz";
import { BidAskLadder, LeverageBars, RiskBudgetBar } from "@/components/education/diagrams";
import { OrderBookSimulator } from "@/components/orderbook/order-book-simulator";

/**
 * MDX components available to every educational article. Required by @next/mdx for the App Router.
 * Components here are presentation only: article logic lives in src/lib/content.
 */
export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    ...components,
    Claim,
    Quiz,
    BidAskLadder,
    LeverageBars,
    RiskBudgetBar,
    OrderBookSimulator,
  };
}
