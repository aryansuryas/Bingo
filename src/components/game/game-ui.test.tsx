// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Board } from "./Board";
import { ComputerCard } from "./ComputerCard";
import { LetterTracker } from "./LetterTracker";
import { ResultDialog } from "./dialogs";
import { LINES } from "@/lib/engine";
import type { GameState } from "@/lib/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useParams: () => ({ id: "7" }),
  usePathname: () => "/game/7",
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("@/components/AuthProvider", () => ({
  RequireAuth: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({ user: { id: 1, username: "ada", fullName: "Ada L", email: "a@x.com", country: "India" } }),
}));

beforeAll(() => {
  // jsdom has no <dialog> modal support; a minimal stand-in is enough here.
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const natural = Array.from({ length: 25 }, (_, i) => i + 1);

const baseGame = (over: Partial<GameState> = {}): GameState => ({
  id: 7,
  difficulty: "medium",
  mode: "computer",
  status: "playing",
  winner: null,
  turn: "player",
  called: [],
  playerBoard: natural,
  playerLines: 0,
  aiLines: 0,
  letters: { player: "", ai: "" },
  history: [],
  moveCount: 0,
  createdAt: "2026-12-01T10:00:00.000Z",
  finishedAt: null,
  ...over,
});

describe("Board", () => {
  it("lets you click an open number and blocks called ones", () => {
    const onPick = vi.fn();
    render(
      <Board board={natural} called={[3]} completed={[]} glow={[]} interactive onPick={onPick} label="Your card" />,
    );
    expect(screen.getAllByRole("button")).toHaveLength(25);

    fireEvent.click(screen.getByRole("button", { name: /Number 5, not called/ }));
    expect(onPick).toHaveBeenCalledWith(5);

    const calledCell = screen.getByRole("button", { name: /Number 3, called/ });
    expect((calledCell as HTMLButtonElement).disabled).toBe(true);
  });

  it("is fully disabled while it is not your turn", () => {
    render(
      <Board board={natural} called={[]} completed={[]} glow={[]} interactive={false} label="Your card" />,
    );
    for (const b of screen.getAllByRole("button")) expect((b as HTMLButtonElement).disabled).toBe(true);
  });

  it("draws an animated strike through each newly completed line", () => {
    const { container } = render(
      <Board
        board={natural}
        called={[1, 2, 3, 4, 5]}
        completed={[LINES[0]]}
        glow={[LINES[0]]}
        interactive={false}
        label="Your card"
      />,
    );
    expect(container.querySelectorAll(".line-strike")).toHaveLength(1);
    expect(container.querySelectorAll(".line-strike-animate")).toHaveLength(1);
  });
});

describe("LetterTracker", () => {
  it("glows one B-I-N-G-O letter for each earned line", () => {
    const { container } = render(<LetterTracker earned="BIN" side="YOU" />);
    expect(container.querySelectorAll(".active-letter")).toHaveLength(3);
    expect(screen.getByText("3/5")).toBeTruthy();
  });
});

describe("ComputerCard", () => {
  it("keeps the card hidden and shows only how many numbers are marked", () => {
    render(
      <ComputerCard called={[1, 2, 3]} completed={[]} glow={[]} revealed={false} gameId={7} status="playing" />,
    );
    expect(screen.getByText("HIDDEN")).toBeTruthy();
    expect(screen.getByText("3 / 25 marked")).toBeTruthy();
    expect(screen.queryAllByRole("button")).toHaveLength(0); // no numbers on the page at all
  });

  it("stamps BINGO only when the computer really won, never on a quit", () => {
    const common = { board: natural, called: natural, completed: [], glow: [], revealed: true, gameId: 7, winner: "ai" };
    const { unmount } = render(<ComputerCard {...common} status="finished" />);
    expect(screen.getByText("BINGO")).toBeTruthy();
    unmount();
    render(<ComputerCard {...common} status="abandoned" />);
    expect(screen.queryByText("BINGO")).toBeNull();
  });
});

describe("ResultDialog", () => {
  const show = (g: Partial<GameState>) =>
    render(<ResultDialog game={baseGame(g)} open onClose={() => {}} onPlayAgain={() => {}} />);

  it("says the right thing for a win, a loss, a draw and a quit", () => {
    show({ status: "finished", winner: "player" });
    expect(screen.getByText("You win")).toBeTruthy();
    cleanup();
    show({ status: "finished", winner: "ai" });
    expect(screen.getByText("Computer wins")).toBeTruthy();
    cleanup();
    show({ status: "draw", winner: null });
    expect(screen.getByText("It's a draw")).toBeTruthy();
    cleanup();
    show({ status: "abandoned", winner: "ai" });
    expect(screen.getByText("Game abandoned")).toBeTruthy();
    expect(screen.getByText(/You quit this game/)).toBeTruthy();
    expect(screen.queryByText(/finished five lines first/)).toBeNull();
  });

  it("shows both line counts with labels, so a computer win can never read as your own Bingo", () => {
    show({ status: "finished", winner: "ai", playerLines: 4, aiLines: 5 });
    expect(screen.getByText("Your lines")).toBeTruthy();
    expect(screen.getByText("4 / 5")).toBeTruthy();
    expect(screen.getByText("Computer lines")).toBeTruthy();
    expect(screen.getByText("5 / 5")).toBeTruthy();
  });
});

describe("game screen (mocked API)", () => {
  const json = (data: unknown, status = 200) =>
    Promise.resolve(new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } }));

  async function mountWith(handler: (url: string, init?: RequestInit) => Promise<Response>) {
    vi.stubGlobal("fetch", vi.fn((url: string, init?: RequestInit) => handler(String(url), init)));
    const { default: GamePage } = await import("@/app/game/[id]/page");
    return render(<GamePage />);
  }

  it("plays a turn: your number is marked at once, then the computer answers", async () => {
    const after = baseGame({
      called: [5, 9],
      playerLines: 0,
      history: [
        { moveNo: 1, by: "player", number: 5 },
        { moveNo: 2, by: "ai", number: 9 },
      ],
      moveCount: 2,
    });
    const posted: unknown[] = [];
    await mountWith((url, init) => {
      if (url.endsWith("/api/games/7") && (init?.method ?? "GET") === "GET") return json({ game: baseGame() });
      if (url.includes("/move")) {
        posted.push(JSON.parse(String(init?.body)));
        return json({ game: { ...after, playerMove: 5, aiMove: 9 }, playerMove: 5, aiMove: 9 });
      }
      if (url.includes("/api/games?page=1")) return json({ games: [], total: 0 });
      return json({}, 404);
    });

    expect(await screen.findByText(/Your turn/)).toBeTruthy();
    expect(screen.getByText("0 / 25 marked")).toBeTruthy();
    expect(screen.getByText("How to win")).toBeTruthy(); // strategy tip while playing

    fireEvent.click(screen.getByRole("button", { name: /Number 5, not called/ }));
    expect(await screen.findByText(/Computer is choosing/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Number 5, called/ })).toBeTruthy(); // marked immediately

    await waitFor(() => expect(screen.getByText(/Your turn/)).toBeTruthy(), { timeout: 3000 });
    expect(posted).toEqual([{ number: 5 }]);
    expect(screen.getByRole("button", { name: /Number 9, called/ })).toBeTruthy(); // computer's pick on your card
    expect(screen.getByText("2 / 25 marked")).toBeTruthy(); // and on its sealed card
  });

  it("lights a completed line immediately and applies the computer's progress as soon as it responds", async () => {
    let resolveMove!: (response: Response) => void;
    const before = baseGame({
      called: [1, 2, 3, 4],
      history: [1, 2, 3, 4].map((number, i) => ({ moveNo: i + 1, by: "player", number })),
      moveCount: 4,
    });

    await mountWith((url, init) => {
      if (url.endsWith("/api/games/7") && (init?.method ?? "GET") === "GET") return json({ game: before });
      if (url.includes("/move")) {
        return new Promise((resolve) => {
          resolveMove = resolve;
        });
      }
      if (url.includes("/api/games?page=1")) return json({ games: [], total: 0 });
      return json({}, 404);
    });

    expect(await screen.findAllByText("0 of 5 lines")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: /Number 5, not called/ }));
    expect(screen.getByText("1 of 5 lines")).toBeTruthy();
    expect(document.querySelectorAll(".active-letter")).toHaveLength(1);
    expect(document.querySelectorAll(".line-strike-animate")).toHaveLength(1);

    const after = baseGame({
      called: [1, 2, 3, 4, 5, 6],
      playerLines: 1,
      aiLines: 1,
      letters: { player: "B", ai: "B" },
      lastLines: { player: [0], ai: [5] },
      playerMove: 5,
      aiMove: 6,
      history: [
        ...before.history,
        { moveNo: 5, by: "player", number: 5 },
        { moveNo: 6, by: "ai", number: 6 },
      ],
      moveCount: 6,
    });
    resolveMove(await json({ game: after }));
    expect(await screen.findByText(/Computer is choosing/)).toBeTruthy();
    await waitFor(() => expect(document.querySelectorAll(".active-letter")).toHaveLength(2));
    expect(screen.getAllByText("1 of 5 lines")).toHaveLength(2);
    await waitFor(() => expect(screen.getByText(/Your turn/)).toBeTruthy(), { timeout: 3000 });
  });

  it("shows a quit game as 'You quit', not as a computer win, and does not pop the result up again", async () => {
    await mountWith((url) => {
      if (url.endsWith("/api/games/7"))
        return json({
          game: baseGame({ status: "abandoned", winner: "ai", turn: "over", aiBoard: natural, called: [1, 2], finishedAt: "2026-12-01T10:05:00.000Z" }),
        });
      if (url.includes("/api/games?page=1")) return json({ games: [], total: 0 });
      return json({}, 404);
    });

    expect(await screen.findByText("You quit — recorded as a loss")).toBeTruthy();
    expect(screen.queryByText("The computer completed five lines")).toBeNull();
    expect(screen.queryByText("BINGO")).toBeNull();
    // History panel is present while playing / reviewing.
    expect(await screen.findByText(/No finished games yet/)).toBeTruthy();
    // The dialog was not opened automatically for an already finished game.
    const dialog = document.querySelector("dialog")!;
    await new Promise((r) => setTimeout(r, 1200));
    expect(dialog.hasAttribute("open")).toBe(false);
  });

  it("tells a network failure apart from 'card not found'", async () => {
    await mountWith(() => json({ error: { code: "internal", message: "Something went wrong on our side." } }, 500));
    expect(await screen.findByText("Could not load the game")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });
});
