/*
 * bfs.c — Missionaries & Cannibals BFS Solver
 * ATC Theme: M-class (missionaries) and C-class (cannibals) aircraft
 *
 * Problem:
 *   3 M-class and 3 C-class aircraft must cross from Zone Alpha to Zone Bravo
 *   via a ferry with capacity 2.
 *   Constraint: C-class must never outnumber M-class in any zone (if M > 0).
 *
 * Algorithm: Breadth-First Search (BFS) — guarantees shortest path.
 *
 * Compile:  gcc -o bfs bfs.c
 * Run:      ./bfs
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* ─── Constants ────────────────────────────────────────────────────── */

#define TOTAL_M    3
#define TOTAL_C    3
#define BOAT_CAP   2

/* State space upper bound: (M+1) * (C+1) * 2 = 4 * 4 * 2 = 32 */
#define MAX_STATES 64
#define MAX_QUEUE  512

/* ─── State ─────────────────────────────────────────────────────────── */

typedef struct {
    int ma;     /* missionaries in Zone Alpha */
    int ca;     /* cannibals in Zone Alpha    */
    int ferry;  /* 1 = ferry at Alpha, 0 = at Bravo */
} State;

/* State encoded as a single integer for visited[] lookup */
static int encode(State s) {
    return s.ma * 8 + s.ca * 2 + s.ferry;
}

/* Two states are equal */
static int state_eq(State a, State b) {
    return a.ma == b.ma && a.ca == b.ca && a.ferry == b.ferry;
}

/* ─── Validity ──────────────────────────────────────────────────────── */

static int is_valid(int ma, int ca) {
    int mb = TOTAL_M - ma;
    int cb = TOTAL_C - ca;

    if (ma < 0 || ca < 0 || ma > TOTAL_M || ca > TOTAL_C) return 0;

    /* Zone Alpha: if missionaries present, they must not be outnumbered */
    if (ma > 0 && ma < ca) return 0;

    /* Zone Bravo: same rule */
    if (mb > 0 && mb < cb) return 0;

    return 1;
}

/* ─── BFS Node ──────────────────────────────────────────────────────── */

typedef struct {
    State state;
    int   parent; /* index of parent node in node pool, -1 if root */
} Node;

/* ─── BFS ───────────────────────────────────────────────────────────── */

/*
 * Returns the index of the goal node in `pool`, or -1 if unsolvable.
 * `pool_size` is set to the number of nodes stored.
 * `explored`  counts how many states were dequeued.
 */
static int bfs(Node pool[], int *pool_size, int *explored) {
    /* Queue stores indices into pool[] */
    int queue[MAX_QUEUE];
    int q_front = 0, q_back = 0;

    int visited[MAX_STATES];
    memset(visited, 0, sizeof(visited));

    *pool_size = 0;
    *explored  = 0;

    State start = { TOTAL_M, TOTAL_C, 1 };
    State goal  = { 0, 0, 0 };

    /* Push start */
    pool[0].state  = start;
    pool[0].parent = -1;
    *pool_size     = 1;
    queue[q_back++ % MAX_QUEUE] = 0;
    visited[encode(start)]      = 1;

    while (q_front != q_back) {
        int idx   = queue[q_front++ % MAX_QUEUE];
        State cur = pool[idx].state;
        (*explored)++;

        if (state_eq(cur, goal)) return idx;

        /* Try every valid load: dm missionaries + dc cannibals, 1 <= dm+dc <= BOAT_CAP */
        for (int total = 1; total <= BOAT_CAP; total++) {
            for (int dm = 0; dm <= total; dm++) {
                int dc = total - dm;

                int nma = (cur.ferry == 1) ? cur.ma - dm : cur.ma + dm;
                int nca = (cur.ferry == 1) ? cur.ca - dc : cur.ca + dc;
                int nf  = 1 - cur.ferry;

                if (!is_valid(nma, nca)) continue;

                State ns = { nma, nca, nf };
                int   ek = encode(ns);

                if (!visited[ek]) {
                    visited[ek]            = 1;
                    pool[*pool_size].state  = ns;
                    pool[*pool_size].parent = idx;
                    queue[q_back++ % MAX_QUEUE] = *pool_size;
                    (*pool_size)++;
                }
            }
        }
    }
    return -1; /* no solution */
}

/* ─── Path Extraction ────────────────────────────────────────────────── */

/*
 * Walk from goal node back to root, reversing into `path[]`.
 * Returns path length (number of states, including start and goal).
 */
static int extract_path(Node pool[], int goal_idx, State path[], int max_path) {
    /* Collect nodes from goal → start */
    int tmp[MAX_STATES];
    int len = 0;
    int cur = goal_idx;
    while (cur != -1 && len < max_path) {
        tmp[len++] = cur;
        cur = pool[cur].parent;
    }
    /* Reverse */
    for (int i = 0; i < len; i++)
        path[i] = pool[tmp[len - 1 - i]].state;
    return len;
}

/* ─── Display Helpers ────────────────────────────────────────────────── */

static void print_separator(void) {
    printf("  ─────────────────────────────────────────────────\n");
}

static void print_state(State s, int step) {
    int mb = TOTAL_M - s.ma;
    int cb = TOTAL_C - s.ca;

    printf("  Step %-2d │ Zone Alpha: %dM %dC  │  Zone Bravo: %dM %dC  │  Ferry: %s\n",
           step,
           s.ma, s.ca,
           mb, cb,
           s.ferry == 1 ? "ALPHA" : "BRAVO");
}

static void print_move(State from, State to, int step) {
    int dm  = abs(from.ma - to.ma);
    int dc  = abs(from.ca - to.ca);
    char *dir = (from.ferry == 1) ? "Alpha → Bravo" : "Bravo → Alpha";

    printf("         │ Move: %dM + %dC  (%s)\n", dm, dc, dir);
}

static void print_banner(void) {
    printf("\n");
    printf("  ╔═════════════════════════════════════════════════╗\n");
    printf("  ║   ATC MISSIONARIES & CANNIBALS — BFS SOLVER    ║\n");
    printf("  ║   Air Traffic Control System  v1.0             ║\n");
    printf("  ╚═════════════════════════════════════════════════╝\n");
    printf("\n");
    printf("  Rules:\n");
    printf("    · Ferry capacity: max %d aircraft per crossing\n", BOAT_CAP);
    printf("    · At least 1 aircraft must pilot the ferry\n");
    printf("    · C-class must NOT outnumber M-class in any zone (if M > 0)\n");
    printf("    · Goal: move all aircraft from Zone Alpha to Zone Bravo\n");
    printf("\n");
}

/* ─── Main ──────────────────────────────────────────────────────────── */

int main(void) {
    print_banner();

    Node  pool[MAX_STATES];
    int   pool_size = 0;
    int   explored  = 0;

    printf("  [ BFS ] Solving...\n\n");
    int goal_idx = bfs(pool, &pool_size, &explored);

    if (goal_idx == -1) {
        printf("  [ ERROR ] No solution found.\n");
        return 1;
    }

    /* Extract path */
    State path[MAX_STATES];
    int   path_len = extract_path(pool, goal_idx, path, MAX_STATES);
    int   moves    = path_len - 1;

    printf("  [ BFS ] Solution found!\n");
    printf("          Optimal moves  : %d\n", moves);
    printf("          Nodes explored : %d\n", explored);
    printf("          States in pool : %d\n\n", pool_size);

    print_separator();
    printf("  SOLUTION PATH\n");
    print_separator();

    for (int i = 0; i < path_len; i++) {
        print_state(path[i], i);
        if (i < path_len - 1)
            print_move(path[i], path[i + 1], i + 1);
        if (i < path_len - 1)
            print_separator();
    }

    print_separator();
    printf("\n  [ ATC ] Mission complete. All aircraft transferred safely.\n\n");

    /* Print compact path summary */
    printf("  Path summary:\n  ");
    for (int i = 0; i < path_len; i++) {
        printf("%dM%dC%c", path[i].ma, path[i].ca, path[i].ferry ? 'A' : 'B');
        if (i < path_len - 1) printf(" → ");
    }
    printf("\n\n");

    return 0;
}
