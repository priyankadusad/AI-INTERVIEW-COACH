from __future__ import annotations

from typing import Dict, List, Any

QUESTION_BANK: List[Dict[str, Any]] = [
    {
        "question_id": "java_int_size",
        "topic": "OOP & Design",
        "domain_aliases": ["OOP & Design", "Core CS Subjects", "Java Fundamentals"],
        "difficulty": "Entry-level Campus",
        "prompt": "What is the size of the int data type in Java, and why is it platform-independent?",
        "hint": "State the exact bit/byte width defined by the Java Language Specification and explain how the JVM enforces it.",
        "is_verified_reference": True,
        "correct_answer": "4 bytes (32 bits).",
        "ai_explanation": (
            "In Java, the int data type has a fixed size of 32 bits, which equals 4 bytes. "
            "Unlike C or C++ where int width depends on the underlying CPU architecture or compiler, "
            "the Java Virtual Machine (JVM) specification mandates a uniform 32-bit signed two's-complement representation "
            "ranging from -2,147,483,648 (-2^31) to 2,147,483,647 (2^31 - 1) across every OS and hardware platform."
        ),
        "suggested_answer": (
            "In Java, the primitive int data type is always 4 bytes (32 bits), representing a signed two's-complement integer "
            "from -2^31 to 2^31 - 1. It is platform-independent because the Java Language Specification fixes primitive sizes "
            "and bytecode executes inside the JVM rather than relying on host-compiler word lengths like C/C++."
        ),
        "key_concepts": [
            "4 bytes",
            "32 bits",
            "jvm",
            "platform-independent",
            "signed",
            "2^31",
            "two's complement",
            "fixed size",
        ],
        "wrong_patterns": [
            "2 bytes",
            "two bytes",
            "16 bits",
            "16-bit",
            "64 bits",
            "64-bit",
            "8 bytes",
            "eight bytes",
            "1 byte",
            "8 bits",
            "depends on os",
            "depends on the operating system",
            "varies by machine",
            "compiler dependent",
        ],
        "snippets": {
            "Java": (
                "public class IntSpec {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"Bytes: \" + Integer.BYTES); // 4\n"
                "        System.out.println(\"Bits: \" + Integer.SIZE);   // 32\n"
                "        System.out.println(\"Range: \" + Integer.MIN_VALUE + \" to \" + Integer.MAX_VALUE);\n"
                "    }\n"
                "}"
            ),
            "C++": (
                "// Contrast with C++ where sizeof(int) is implementation-defined (typically 4 bytes on LP64/LLP64)\n"
                "#include <cstdint>\n"
                "int32_t portableInt = 42; // Explicit 32-bit width in C++"
            ),
            "Python": (
                "# Python int has arbitrary precision; Java enforces fixed 32-bit int\n"
                "import struct\n"
                "packed = struct.pack('>i', 42) # 4-byte big-endian signed int\n"
                "print(len(packed)) # 4"
            ),
            "JavaScript": (
                "// JS Numbers are IEEE-754 64-bit floats; typed arrays provide 32-bit ints\n"
                "const view = new Int32Array(1);\n"
                "console.log(view.BYTES_PER_ELEMENT); // 4 bytes (32 bits)"
            ),
            "SQL": (
                "-- Standard SQL INTEGER / INT is also a 4-byte (32-bit) signed integer\n"
                "CREATE TABLE metrics (\n"
                "    id INT PRIMARY KEY -- -2,147,483,648 to 2,147,483,647\n"
                ");"
            ),
        },
        "sample_drafts": {
            "correct": (
                "In Java, the int data type is strictly 4 bytes (32 bits) regardless of the operating system or CPU architecture. "
                "It stores signed two's-complement integers in the range -2^31 to 2^31 - 1. This fixed specification enforced by the JVM "
                "makes Java programs platform-independent."
            ),
            "partial": "The int data type in Java takes 4 bytes of memory to store integer numbers.",
            "wrong": "In Java, an int is 2 bytes (16 bits) on 32-bit systems and 64 bits on 64-bit operating systems.",
        },
    },
    {
        "question_id": "dsa_validate_bst",
        "topic": "Data Structures & Algorithms",
        "domain_aliases": ["Data Structures & Algorithms"],
        "difficulty": "Mid-tier IT Services",
        "prompt": "How do you validate whether a binary tree is a valid Binary Search Tree (BST), and what edge cases must you handle?",
        "hint": "Avoid checking only immediate left/right children; consider subtree bounds or in-order traversal and integer overflow.",
        "is_verified_reference": True,
        "correct_answer": "Recursive [min, max] range bounds or strictly increasing In-Order Traversal in O(N) time and O(H) space.",
        "ai_explanation": (
            "Checking only node.left.val < node.val < node.right.val fails when a deeper node in the left subtree exceeds an ancestor. "
            "Passing tight (min, max) bounds down the recursion — or verifying strictly increasing values during an In-Order Traversal — "
            "guarantees every node satisfies global BST constraints in O(N) time and O(H) auxiliary stack space. "
            "Crucial edge cases include duplicate values (strict inequality) and 32-bit integer boundary nodes (Integer.MIN_VALUE / MAX_VALUE) requiring 64-bit bounds or null sentinels."
        ),
        "suggested_answer": (
            "Use DFS with lower and upper bounds (min, max) initialized to null or 64-bit infinity, tightening (min, node.val) on the left "
            "and (node.val, max) on the right. Alternatively, perform an In-Order Traversal keeping track of the previous visited node and asserting prev < curr. "
            "Time complexity is O(N), space complexity is O(H) for recursion stack, and using Long or nullable bounds prevents 32-bit overflow edge cases."
        ),
        "key_concepts": [
            "min",
            "max",
            "bounds",
            "in-order",
            "inorder",
            "o(n)",
            "o(h)",
            "overflow",
            "duplicate",
            "subtree",
        ],
        "wrong_patterns": [
            "only check left child and right child",
            "o(n^2) is optimal",
            "level order bfs without bounds",
            "allow duplicates on both sides",
        ],
        "snippets": {
            "Java": (
                "boolean isValidBST(TreeNode root) {\n"
                "    return validate(root, Long.MIN_VALUE, Long.MAX_VALUE);\n"
                "}\n"
                "boolean validate(TreeNode node, long min, long max) {\n"
                "    if (node == null) return true;\n"
                "    if (node.val <= min || node.val >= max) return false;\n"
                "    return validate(node.left, min, node.val) && validate(node.right, node.val, max);\n"
                "}"
            ),
            "C++": (
                "bool validate(TreeNode* node, long long minVal, long long maxVal) {\n"
                "    if (!node) return true;\n"
                "    if (node->val <= minVal || node->val >= maxVal) return false;\n"
                "    return validate(node->left, minVal, node->val) &&\n"
                "           validate(node->right, node->val, maxVal);\n"
                "}"
            ),
            "Python": (
                "def is_valid_bst(root, low=float('-inf'), high=float('inf')):\n"
                "    if not root:\n"
                "        return True\n"
                "    if not (low < root.val < high):\n"
                "        return False\n"
                "    return (is_valid_bst(root.left, low, root.val) and\n"
                "            is_valid_bst(root.right, root.val, high))"
            ),
            "JavaScript": (
                "function isValidBST(root, min = -Infinity, max = Infinity) {\n"
                "  if (!root) return true;\n"
                "  if (root.val <= min || root.val >= max) return false;\n"
                "  return isValidBST(root.left, min, root.val) && isValidBST(root.right, root.val, max);\n"
                "}"
            ),
            "SQL": (
                "-- Adjacency validation via recursive CTE checking strict parent bounds\n"
                "WITH RECURSIVE tree_bounds AS (\n"
                "    SELECT id, val, CAST(NULL AS INT) AS min_b, CAST(NULL AS INT) AS max_b FROM nodes WHERE parent_id IS NULL\n"
                ")"
            ),
        },
        "sample_drafts": {
            "correct": (
                "We validate a BST using recursive [min, max] bounds so every node in a left subtree stays strictly below all ancestors. "
                "Alternatively, an in-order traversal must produce strictly increasing values. This runs in O(N) time and O(H) stack space, "
                "and using 64-bit bounds or null sentinels prevents integer overflow on MIN_VALUE/MAX_VALUE."
            ),
            "partial": "You can run an in-order traversal on the binary tree and check if the output array is sorted.",
            "wrong": "Just check at every node that node.left.val < node.val and node.right.val > node.val.",
        },
    },
    {
        "question_id": "dbms_composite_index",
        "topic": "DBMS/SQL",
        "domain_aliases": ["DBMS/SQL"],
        "difficulty": "Mid-tier IT Services",
        "prompt": "Why does a composite B-Tree index on (department_id, created_at) accelerate queries filtering by department_id, and how do you verify it?",
        "hint": "Reference the Leftmost Prefix Rule and execution plan inspection.",
        "is_verified_reference": True,
        "correct_answer": "Composite B-Tree index follows the Leftmost Prefix Rule; verify via EXPLAIN ANALYZE.",
        "ai_explanation": (
            "A composite B-Tree index on (department_id, created_at) sorts rows primarily by department_id and secondarily by created_at. "
            "Under the Leftmost Prefix Rule, queries filtering on department_id alone—or (department_id, created_at)—can seek directly into the B-Tree "
            "in O(log N) instead of scanning the entire table. Queries filtering only by created_at usually cannot use this index efficiently. "
            "Running EXPLAIN ANALYZE confirms whether the planner chooses an Index Scan instead of a Sequential Scan."
        ),
        "suggested_answer": (
            "Because B-Tree keys are lexicographically ordered by the leading column first, (department_id, created_at) satisfies the Leftmost Prefix Rule "
            "for predicates on department_id and range/sort operations on created_at within a department. I verify index utilization and actual execution cost "
            "using EXPLAIN ANALYZE to confirm an Index Scan or Index Only Scan."
        ),
        "key_concepts": [
            "leftmost prefix",
            "b-tree",
            "explain analyze",
            "explain",
            "index scan",
            "lexicographical",
            "department_id",
            "sequential scan",
        ],
        "wrong_patterns": [
            "works equally fast for created_at alone",
            "hash index supports range",
            "replaces primary key automatically",
            "no overhead on writes",
        ],
        "snippets": {
            "SQL": (
                "CREATE INDEX idx_emp_dept_created ON employees (department_id, created_at DESC);\n\n"
                "EXPLAIN ANALYZE\n"
                "SELECT id, full_name, created_at\n"
                "FROM employees\n"
                "WHERE department_id = 42 AND created_at >= '2026-01-01';\n"
                "-- Look for: Index Scan using idx_emp_dept_created"
            ),
            "Java": (
                "// JPA / Hibernate composite index declaration\n"
                "@Table(name = \"employees\", indexes = {\n"
                "    @Index(name = \"idx_emp_dept_created\", columnList = \"department_id, created_at\")\n"
                "})"
            ),
            "Python": (
                "# SQLAlchemy composite index definition\n"
                "Index('idx_emp_dept_created', Employee.department_id, Employee.created_at)"
            ),
            "C++": (
                "// Prepared query relying on (department_id, created_at) B-Tree index\n"
                "const char* sql = \"EXPLAIN ANALYZE SELECT id FROM employees WHERE department_id = $1 ORDER BY created_at DESC\";"
            ),
            "JavaScript": (
                "// Prisma schema composite index\n"
                "// @@index([departmentId, createdAt])"
            ),
        },
        "sample_drafts": {
            "correct": (
                "The composite B-Tree index sorts entries by department_id first and created_at second, so queries filtering by department_id "
                "follow the Leftmost Prefix Rule for O(log N) lookup. You can confirm an Index Scan rather than a Sequential Scan using EXPLAIN ANALYZE."
            ),
            "partial": "An index makes WHERE department_id queries faster because it avoids reading every row in the table.",
            "wrong": "A composite index on (department_id, created_at) works equally well for queries filtering only on created_at via hashing.",
        },
    },
    {
        "question_id": "os_process_thread_deadlock",
        "topic": "Core CS Subjects",
        "domain_aliases": ["Core CS Subjects"],
        "difficulty": "Product Tier 1",
        "prompt": "How do processes and threads differ in memory isolation, and what are Coffman's four necessary conditions for a deadlock?",
        "hint": "Contrast separate virtual address spaces vs. shared heap, then list all 4 Coffman conditions.",
        "is_verified_reference": True,
        "correct_answer": "Processes have isolated virtual address spaces; threads share heap/code. Deadlock requires Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.",
        "ai_explanation": (
            "Each process owns an isolated virtual address space, file descriptors, and PCB, requiring IPC (pipes, sockets, shared memory) to communicate. "
            "Threads within a process share the heap, global data, and code segments while maintaining private stacks and registers. "
            "A deadlock can occur only when all four Coffman conditions hold simultaneously: (1) Mutual Exclusion, (2) Hold and Wait, (3) No Preemption, and (4) Circular Wait."
        ),
        "suggested_answer": (
            "Processes run in isolated virtual memory spaces protected by the MMU, whereas threads inside the same process share heap and address space "
            "with separate stacks and program counters. Deadlocks require all four Coffman conditions simultaneously: Mutual Exclusion, Hold and Wait, "
            "No Preemption, and Circular Wait—breaking any one prevents deadlock."
        ),
        "key_concepts": [
            "isolated",
            "address space",
            "shared heap",
            "mutual exclusion",
            "hold and wait",
            "no preemption",
            "circular wait",
            "stack",
        ],
        "wrong_patterns": [
            "threads have separate virtual address spaces",
            "processes share the same heap by default",
            "only two conditions",
            "round robin causes deadlock",
        ],
        "snippets": {
            "Java": (
                "// Consistent lock ordering breaks Circular Wait (Coffman #4)\n"
                "Object first = System.identityHashCode(lockA) < System.identityHashCode(lockB) ? lockA : lockB;\n"
                "Object second = (first == lockA) ? lockB : lockA;\n"
                "synchronized (first) {\n"
                "    synchronized (second) { /* critical section */ }\n"
                "}"
            ),
            "C++": (
                "// C++17 std::scoped_lock acquires multiple mutexes with deadlock avoidance\n"
                "std::scoped_lock guard(mutexA, mutexB);"
            ),
            "Python": (
                "# Threading shares heap memory; multiprocessing isolates address space\n"
                "from threading import Lock\n"
                "with lock_a:\n"
                "    with lock_b:\n"
                "        pass"
            ),
            "JavaScript": (
                "// Node.js Worker Threads share ArrayBuffer via SharedArrayBuffer, while child_process isolates memory"
            ),
            "SQL": (
                "-- Consistent row locking order inside transactions prevents SQL deadlocks\n"
                "BEGIN; SELECT * FROM accounts WHERE id IN (1, 2) ORDER BY id FOR UPDATE; COMMIT;"
            ),
        },
        "sample_drafts": {
            "correct": (
                "Processes have isolated virtual address spaces, while threads share the process heap and code while keeping separate stacks and registers. "
                "Deadlocks require Coffman's four conditions: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait."
            ),
            "partial": "Threads are lightweight and share memory inside a process, and deadlocks happen when two threads wait on each other.",
            "wrong": "Processes share the same heap by default while threads have separate virtual address spaces.",
        },
    },
    {
        "question_id": "hr_deadline_blocker",
        "topic": "HR/Behavioral",
        "domain_aliases": ["HR/Behavioral"],
        "difficulty": "Entry-level Campus",
        "prompt": "Tell me about a time you faced a critical technical blocker right before a project deadline. How did you handle it?",
        "hint": "Structure your response using STAR (Situation, Task, Action, Result) with measurable outcome.",
        "is_verified_reference": True,
        "correct_answer": "Structured STAR response showing ownership, root-cause triage, proactive stakeholder communication, and verified outcome.",
        "ai_explanation": (
            "Campus recruiters evaluate behavioral answers for structured clarity (STAR), accountability without blaming teammates, "
            "calm debugging under pressure, transparent communication of risk, and a concrete measurable result or takeaway."
        ),
        "suggested_answer": (
            "Situation: 24 hours before our capstone demo, our payment webhook failed under concurrent load. "
            "Task: As backend lead, I needed to stabilize throughput without breaking existing checkout flows. "
            "Action: I isolated the bottleneck via logs to synchronous DB locks, added an idempotent queue worker with retry backoff, and alerted our mentor early. "
            "Result: Latency dropped from 4.2s to 180ms, zero webhooks failed during the demo, and we documented the runbook for future cohorts."
        ),
        "key_concepts": [
            "situation",
            "task",
            "action",
            "result",
            "deadline",
            "communicated",
            "root cause",
            "outcome",
            "metrics",
        ],
        "wrong_patterns": [
            "blamed my teammate",
            "gave up",
            "did not tell anyone",
            "skipped testing",
        ],
        "snippets": {
            "Java": "// STAR Checklist: Situation -> Task -> Action (your ownership) -> Result (quantified impact)",
            "C++": "// STAR Checklist: Situation -> Task -> Action (your ownership) -> Result (quantified impact)",
            "Python": "# STAR Checklist: Situation -> Task -> Action (your ownership) -> Result (quantified impact)",
            "JavaScript": "// STAR Checklist: Situation -> Task -> Action (your ownership) -> Result (quantified impact)",
            "SQL": "-- STAR Checklist: Situation -> Task -> Action (your ownership) -> Result (quantified impact)",
        },
        "sample_drafts": {
            "correct": (
                "Situation: Two days before our final-year project submission, our API timed out during load tests. "
                "Task: I took ownership of stabilizing the endpoint before evaluation. "
                "Action: I profiled slow queries, added a composite index, communicated the risk to my team, and wrote automated regression checks. "
                "Result: Response time fell from 3.5s to 140ms and we passed evaluation with full marks."
            ),
            "partial": "Once our backend crashed before submission, so I stayed up late debugging the database and fixed it in time.",
            "wrong": "My teammate broke the build so I blamed them during the presentation and skipped testing.",
        },
    },
    {
        "question_id": "dsa_sliding_window",
        "topic": "Data Structures & Algorithms",
        "domain_aliases": ["Data Structures & Algorithms"],
        "difficulty": "Entry-level Campus",
        "prompt": "How does the Sliding Window technique optimize finding the longest substring without repeating characters?",
        "hint": "Compare brute force O(N^2) against two pointers + hash map/set O(N).",
        "is_verified_reference": True,
        "correct_answer": "Two pointers with a last-seen index map achieve O(N) time and O(min(N, charset)) space.",
        "ai_explanation": (
            "Instead of restarting from every index in O(N^2), maintain a window [left, right] and a map of each character's last index. "
            "When a duplicate appears inside the current window, jump left to max(left, lastSeen[char] + 1) in O(1), yielding O(N) total time."
        ),
        "suggested_answer": (
            "Maintain a dynamic window [left, right] alongside a hash map storing each character's most recent index. "
            "When s[right] is already inside the active window, advance left directly to lastSeen[s[right]] + 1 and update maxLength. "
            "This achieves O(N) time and O(min(N, alphabet)) space."
        ),
        "key_concepts": ["two pointers", "hash map", "o(n)", "window", "left", "right", "duplicate"],
        "wrong_patterns": ["o(n^3)", "sorting the string", "binary search on characters"],
        "snippets": {
            "Java": (
                "int lengthOfLongestSubstring(String s) {\n"
                "    Map<Character, Integer> seen = new HashMap<>();\n"
                "    int left = 0, best = 0;\n"
                "    for (int right = 0; right < s.length(); right++) {\n"
                "        char c = s.charAt(right);\n"
                "        if (seen.containsKey(c)) left = Math.max(left, seen.get(c) + 1);\n"
                "        seen.put(c, right);\n"
                "        best = Math.max(best, right - left + 1);\n"
                "    }\n"
                "    return best;\n"
                "}"
            ),
            "Python": (
                "def length_of_longest_substring(s: str) -> int:\n"
                "    seen, left, best = {}, 0, 0\n"
                "    for right, ch in enumerate(s):\n"
                "        if ch in seen and seen[ch] >= left:\n"
                "            left = seen[ch] + 1\n"
                "        seen[ch] = right\n"
                "        best = max(best, right - left + 1)\n"
                "    return best"
            ),
            "C++": (
                "int lengthOfLongestSubstring(string s) {\n"
                "    vector<int> seen(256, -1);\n"
                "    int left = 0, best = 0;\n"
                "    for (int r = 0; r < (int)s.size(); ++r) {\n"
                "        left = max(left, seen[(unsigned char)s[r]] + 1);\n"
                "        seen[(unsigned char)s[r]] = r;\n"
                "        best = max(best, r - left + 1);\n"
                "    }\n"
                "    return best;\n"
                "}"
            ),
            "JavaScript": (
                "function lengthOfLongestSubstring(s) {\n"
                "  const seen = new Map();\n"
                "  let left = 0, best = 0;\n"
                "  for (let right = 0; right < s.length; right++) {\n"
                "    if (seen.has(s[right])) left = Math.max(left, seen.get(s[right]) + 1);\n"
                "    seen.set(s[right], right);\n"
                "    best = Math.max(best, right - left + 1);\n"
                "  }\n"
                "  return best;\n"
                "}"
            ),
            "SQL": "-- Sliding window analytics in SQL typically use window frames: ROWS BETWEEN 6 PRECEDING AND CURRENT ROW",
        },
        "sample_drafts": {
            "correct": "Use a sliding window with left and right pointers and a hash map of last-seen character indices to jump left forward in O(1), yielding O(N) time and O(min(N, charset)) space.",
            "partial": "Keep a set of characters in a window and expand the right pointer while removing duplicates.",
            "wrong": "Sort the string first and count adjacent unique characters in O(N log N).",
        },
    },
    {
        "question_id": "oop_solid_principles",
        "topic": "OOP & Design",
        "domain_aliases": ["OOP & Design"],
        "difficulty": "Mid-tier IT Services",
        "prompt": "Explain Dependency Inversion (D in SOLID) and why it improves unit testability in production services.",
        "hint": "Mention high-level modules depending on abstractions rather than concrete implementations.",
        "is_verified_reference": True,
        "correct_answer": "High-level business logic depends on interfaces/abstractions rather than concrete classes, enabling mock/stub injection.",
        "ai_explanation": (
            "The Dependency Inversion Principle states that high-level policy modules should not depend on low-level implementation details; "
            "both should depend on abstractions (interfaces). Injecting interfaces via constructors lets unit tests swap real databases or payment gateways for lightweight fakes."
        ),
        "suggested_answer": (
            "Dependency Inversion ensures high-level business rules depend on abstractions (interfaces) instead of concrete drivers. "
            "Combined with constructor dependency injection, tests can pass in-memory stubs instead of live databases, keeping test suites deterministic and fast."
        ),
        "key_concepts": ["abstraction", "interface", "high-level", "low-level", "injection", "testability", "mock"],
        "wrong_patterns": ["means inheriting from concrete classes", "global static singletons everywhere"],
        "snippets": {
            "Java": (
                "interface PaymentGateway { boolean charge(int cents); }\n"
                "class CheckoutService {\n"
                "    private final PaymentGateway gateway;\n"
                "    CheckoutService(PaymentGateway gateway) { this.gateway = gateway; }\n"
                "}"
            ),
            "Python": (
                "from typing import Protocol\n"
                "class PaymentGateway(Protocol):\n"
                "    def charge(self, cents: int) -> bool: ...\n"
                "class CheckoutService:\n"
                "    def __init__(self, gateway: PaymentGateway): self.gateway = gateway"
            ),
            "C++": (
                "struct PaymentGateway { virtual bool charge(int cents) = 0; virtual ~PaymentGateway() = default; };\n"
                "class CheckoutService { PaymentGateway& gw; public: explicit CheckoutService(PaymentGateway& g): gw(g) {} };"
            ),
            "JavaScript": (
                "class CheckoutService {\n"
                "  constructor(paymentGateway) { this.gateway = paymentGateway; }\n"
                "}"
            ),
            "SQL": "-- Decouple application repositories from raw schema details via views or repository interfaces",
        },
        "sample_drafts": {
            "correct": "Dependency Inversion states high-level modules should depend on abstractions/interfaces rather than concrete classes, allowing constructor injection of mocks for fast unit testing.",
            "partial": "It means using interfaces so classes are loosely coupled.",
            "wrong": "Dependency Inversion means creating static global singletons inside every service class.",
        },
    },
    {
        "question_id": "dbms_acid_isolation",
        "topic": "DBMS/SQL",
        "domain_aliases": ["DBMS/SQL"],
        "difficulty": "Product Tier 1",
        "prompt": "What are the ACID properties in relational databases, and how does Isolation prevent Dirty Reads vs. Phantom Reads?",
        "hint": "Define Atomicity, Consistency, Isolation, Durability and distinguish Read Committed vs. Serializable.",
        "is_verified_reference": True,
        "correct_answer": "Atomicity, Consistency, Isolation, Durability; Read Committed stops dirty reads while Repeatable Read/Serializable stops phantom reads.",
        "ai_explanation": (
            "ACID guarantees reliable transactions: Atomicity (all-or-nothing), Consistency (valid invariants), Isolation (concurrent execution equivalence), and Durability (persisted after commit). "
            "Read Committed prevents Dirty Reads (uncommitted data), whereas Serializable (or range/gap locks in MVCC) prevents Phantom Reads (new matching rows inserted mid-transaction)."
        ),
        "suggested_answer": (
            "ACID stands for Atomicity, Consistency, Isolation, and Durability. Isolation levels trade concurrency for safety: "
            "Read Committed prevents Dirty Reads, Repeatable Read prevents Non-Repeatable Reads, and Serializable (or gap locking) prevents Phantom Reads."
        ),
        "key_concepts": ["atomicity", "consistency", "isolation", "durability", "dirty read", "phantom read", "serializable"],
        "wrong_patterns": ["read uncommitted prevents dirty reads", "durability means caching in ram only"],
        "snippets": {
            "SQL": "SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;\nBEGIN;\nSELECT SUM(balance) FROM ledger;\nCOMMIT;",
            "Java": "@Transactional(isolation = Isolation.SERIALIZABLE)\npublic void transfer() { /* ... */ }",
            "Python": "with engine.connect().execution_options(isolation_level='SERIALIZABLE') as conn:\n    pass",
            "C++": "// Execute SET TRANSACTION ISOLATION LEVEL SERIALIZABLE before BEGIN",
            "JavaScript": "await prisma.$transaction(async (tx) => { /* ... */ }, { isolationLevel: 'Serializable' });",
        },
        "sample_drafts": {
            "correct": "ACID stands for Atomicity, Consistency, Isolation, and Durability. Read Committed prevents dirty reads of uncommitted writes, while Serializable isolation prevents phantom reads where range queries return newly inserted rows.",
            "partial": "ACID means Atomicity, Consistency, Isolation, Durability, which keeps database transactions safe.",
            "wrong": "Read Uncommitted prevents dirty reads and Durability means storing data only in RAM.",
        },
    },
]


def build_question_queue(focus_areas: List[str], total_questions: int) -> List[Dict[str, Any]]:
    normalized_focus = {f.strip() for f in focus_areas}
    prioritized: List[Dict[str, Any]] = []
    remaining: List[Dict[str, Any]] = []

    for q in QUESTION_BANK:
        aliases = set(q.get("domain_aliases", [])) | {q["topic"]}
        if aliases & normalized_focus:
            prioritized.append(q)
        else:
            remaining.append(q)

    # Always keep Java int benchmark early when OOP/Design or Core CS is chosen
    ordered = prioritized + remaining
    if total_questions <= len(ordered):
        return ordered[:total_questions]

    # Cycle cleanly with unique suffixed IDs if user selects 10 or 15 questions
    queue = list(ordered)
    cycle_idx = 1
    while len(queue) < total_questions:
        base = ordered[(len(queue) - len(ordered)) % len(ordered)]
        cloned = dict(base)
        cloned["question_id"] = f"{base['question_id']}__r{cycle_idx}"
        queue.append(cloned)
        cycle_idx += 1
    return queue
