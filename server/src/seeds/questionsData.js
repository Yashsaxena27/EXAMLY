export const SEED_QUESTIONS = [
  // =========================================================================
  // JavaScript (10 questions)
  // =========================================================================
  {
    seedKey: 'js-01',
    questionText:
      'What is the output order of console logs when Promise.resolve().then(...) and setTimeout(..., 0) are scheduled in the same synchronous block?',
    options: [
      'setTimeout runs before Promise.then',
      'Promise.then runs before setTimeout',
      'They run in random order depending on CPU load',
      'Both run synchronously before the call stack clears',
    ],
    correctOptionIndex: 1,
    explanation:
      'Promise callbacks are queued in the microtask queue, which is drained completely before the event loop processes macrotasks like setTimeout.',
    category: 'JavaScript',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'js-02',
    questionText:
      'Which Array method in JavaScript returns a new array without mutating the original array?',
    options: ['splice()', 'sort()', 'map()', 'reverse()'],
    correctOptionIndex: 2,
    explanation:
      'Array.prototype.map() creates and returns a new array, whereas splice(), sort(), and reverse() mutate the array in place.',
    category: 'JavaScript',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'js-03',
    questionText:
      'What happens when a JavaScript closure references an outer function variable after the outer function has returned?',
    options: [
      'A ReferenceError is thrown at runtime',
      'The variable is always reset to undefined',
      'The inner function retains access to the outer lexical environment',
      'The garbage collector immediately destroys the variable',
    ],
    correctOptionIndex: 2,
    explanation:
      'Closures preserve a reference to their lexical scope, keeping referenced outer variables alive even after the outer function completes.',
    category: 'JavaScript',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'js-04',
    questionText:
      'Why does the strict equality operator (===) differ from loose equality (==) in JavaScript?',
    options: [
      '=== compares values without performing implicit type coercion',
      '=== only works on primitive strings and numbers',
      '== compares object properties deeply while === compares references',
      '=== converts both operands to booleans before comparing',
    ],
    correctOptionIndex: 0,
    explanation:
      'Strict equality (===) checks both value and type without type coercion, avoiding unexpected conversions.',
    category: 'JavaScript',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'js-05',
    questionText:
      'What happens when Promise.all([p1, p2, p3]) is called and p2 rejects while p1 and p3 are still pending?',
    options: [
      'Promise.all waits for p1 and p3 to settle before rejecting',
      'Promise.all immediately rejects with p2’s rejection reason',
      'Promise.all resolves with an array containing undefined for p2',
      'Promise.all automatically retries p2 once before failing',
    ],
    correctOptionIndex: 1,
    explanation:
      'Promise.all is fail-fast: it rejects as soon as any input promise rejects, unlike Promise.allSettled which waits for all promises.',
    category: 'JavaScript',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'js-06',
    questionText:
      'Why does a loop using "var i = 0" with asynchronous setTimeout callbacks often log the final loop value for every iteration?',
    options: [
      'setTimeout ignores primitive numbers inside loops',
      'var is function-scoped, so all callbacks close over the same binding of i',
      'JavaScript hoists setTimeout above the for loop',
      'var variables are frozen after the first loop iteration',
    ],
    correctOptionIndex: 1,
    explanation:
      'Variables declared with var share a single function/global binding across all loop iterations, whereas let creates a fresh block-scoped binding per iteration.',
    category: 'JavaScript',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'js-07',
    questionText:
      'Inside an async function, what does "await" do when applied to a non-Promise value such as 42?',
    options: [
      'Throws a TypeError because await only accepts Promise instances',
      'Blocks the main thread synchronously for one tick',
      'Wraps the value in a resolved Promise and resumes execution as a microtask',
      'Returns undefined because 42 has no .then method',
    ],
    correctOptionIndex: 2,
    explanation:
      'await converts non-promise values via Promise.resolve semantics and suspends the async function until the microtask queue resumes it.',
    category: 'JavaScript',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'js-08',
    questionText:
      'Which Promise combinator settles only after every input promise has either fulfilled or rejected, returning status objects for each?',
    options: [
      'Promise.race()',
      'Promise.any()',
      'Promise.allSettled()',
      'Promise.resolve()',
    ],
    correctOptionIndex: 2,
    explanation:
      'Promise.allSettled() waits for every promise to complete regardless of fulfillment or rejection and returns { status, value | reason } entries.',
    category: 'JavaScript',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'js-09',
    questionText:
      'How can a continuous recursive microtask chain (e.g., scheduling Promise.resolve().then(...) inside itself) affect a JavaScript runtime?',
    options: [
      'It distributes work evenly across background worker threads',
      'It can starve the macrotask queue (I/O, timers, UI events) because microtasks drain before the next macrotask',
      'It triggers automatic garbage collection after 10 iterations',
      'It converts microtasks into macrotasks after the first cycle',
    ],
    correctOptionIndex: 1,
    explanation:
      'Because the event loop drains the entire microtask queue before moving to the next phase, unbounded microtask recursion can starve timers and I/O callbacks.',
    category: 'JavaScript',
    difficulty: 'hard',
    isActive: true,
  },
  {
    seedKey: 'js-10',
    questionText:
      'What is the key difference between structuredClone(obj) and Object.assign({}, obj) when copying nested objects in modern JavaScript?',
    options: [
      'Object.assign performs a deep copy while structuredClone performs a shallow copy',
      'structuredClone creates a deep clone of supported types, whereas Object.assign copies only top-level references',
      'structuredClone preserves prototype chains and class methods',
      'Object.assign throws an error if nested objects are present',
    ],
    correctOptionIndex: 1,
    explanation:
      'Object.assign copies only enumerable own top-level properties (shallow copy), whereas structuredClone deep-clones nested structures (though not functions).',
    category: 'JavaScript',
    difficulty: 'hard',
    isActive: true,
  },

  // =========================================================================
  // React (8 questions)
  // =========================================================================
  {
    seedKey: 'react-01',
    questionText:
      'In React, why should list items rendered with .map() have a stable, unique key prop?',
    options: [
      'Keys are required by CSS Grid to align child components',
      'Keys help React identify which items changed, were added, or were removed during reconciliation',
      'Keys automatically memoize component props across renders',
      'Keys prevent components from accessing parent context',
    ],
    correctOptionIndex: 1,
    explanation:
      'React uses keys during reconciliation to match elements between renders and avoid unnecessary DOM mutations or state mismatches.',
    category: 'React',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'react-02',
    questionText:
      'What is the purpose of returning a cleanup function from a React useEffect hook?',
    options: [
      'To force an immediate synchronous re-render',
      'To clear component state when props change',
      'To cancel subscriptions, timers, or listeners before re-running or unmounting',
      'To convert an asynchronous effect into a synchronous effect',
    ],
    correctOptionIndex: 2,
    explanation:
      'React executes the cleanup function before running the effect again and when the component unmounts to prevent memory leaks and stale callbacks.',
    category: 'React',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'react-03',
    questionText:
      'When updating React state that depends on the previous state value, which pattern is safest against batched updates?',
    options: [
      'setCount(count + 1) called multiple times in one handler',
      'Mutating the state variable directly and calling forceUpdate',
      'Using a functional updater like setCount((prev) => prev + 1)',
      'Reading the updated value from document.getElementById',
    ],
    correctOptionIndex: 2,
    explanation:
      'Functional state updates receive the latest pending state value, ensuring queued updates in the same batch do not overwrite each other.',
    category: 'React',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'react-04',
    questionText:
      'Which React hook is most appropriate for persisting a mutable value across renders without triggering a re-render when updated?',
    options: ['useState', 'useEffect', 'useRef', 'useReducer'],
    correctOptionIndex: 2,
    explanation:
      'useRef returns a mutable ref object whose .current property persists across renders without causing re-renders when modified.',
    category: 'React',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'react-05',
    questionText:
      'Why does mutating an array in React state directly (e.g., items.push(x); setItems(items)) typically fail to trigger a UI update?',
    options: [
      'React freezes all state arrays with Object.freeze in production',
      'React compares state references with Object.is, so the unchanged array reference skips re-rendering',
      'Array.push returns the element instead of the array',
      'State updates only work inside useEffect hooks',
    ],
    correctOptionIndex: 1,
    explanation:
      'React uses Object.is comparison on state values; mutating an existing object or array keeps the same reference, so React bails out of re-rendering.',
    category: 'React',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'react-06',
    questionText:
      'What problem can arise when using array indices (index) as React keys for a list whose items can be reordered, filtered, or deleted?',
    options: [
      'React refuses to compile JSX containing index keys',
      'Component state and DOM focus can become attached to the wrong items after reordering',
      'Array indices cause infinite useEffect loops',
      'Browser localStorage gets cleared on every render',
    ],
    correctOptionIndex: 1,
    explanation:
      'When list order changes, index keys map old position-based state to different data items, causing subtle UI and input state bugs.',
    category: 'React',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'react-07',
    questionText:
      'In React, how can an asynchronous fetch inside useEffect avoid updating state with a stale response if a prop changes quickly?',
    options: [
      'Replace fetch with synchronous XMLHttpRequest',
      'Use an AbortController or an ignore/cancelled boolean flag inside the effect cleanup function',
      'Call useEffect twice in the same component',
      'Store the response inside window.location.hash',
    ],
    correctOptionIndex: 1,
    explanation:
      'Using an AbortController or cleanup cancellation flag ignores or aborts outdated in-flight requests so stale responses cannot overwrite newer state.',
    category: 'React',
    difficulty: 'hard',
    isActive: true,
  },
  {
    seedKey: 'react-08',
    questionText:
      'What happens to a React component tree when a parent component re-renders and a child component is wrapped in React.memo?',
    options: [
      'The child never renders again under any circumstances',
      'React skips re-rendering the child if its props are shallowly equal and it consumes no changed context or internal state',
      'React automatically moves the child into a Web Worker',
      'React unmounts and remounts the child on every parent render',
    ],
    correctOptionIndex: 1,
    explanation:
      'React.memo shallowly compares previous and next props to skip unnecessary child renders when props have not changed.',
    category: 'React',
    difficulty: 'hard',
    isActive: true,
  },

  // =========================================================================
  // Node.js (10 questions)
  // =========================================================================
  {
    seedKey: 'node-01',
    questionText:
      'In Node.js, what is the primary advantage of using asynchronous non-blocking I/O for network and file operations?',
    options: [
      'It runs JavaScript code across all CPU cores automatically',
      'It allows the single event loop thread to handle other requests while waiting for I/O completion',
      'It eliminates the need for error handling in callbacks and promises',
      'It compiles JavaScript directly into machine code at startup',
    ],
    correctOptionIndex: 1,
    explanation:
      'Non-blocking I/O frees the Node.js event loop to continue serving other concurrent requests instead of idling on I/O.',
    category: 'Node.js',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'node-02',
    questionText:
      'In Node.js ES modules ("type": "module"), how must local relative file imports be specified?',
    options: [
      'Using require() without file extensions',
      'Including the explicit file extension such as .js',
      'Wrapping paths in square brackets',
      'Prefixing all local paths with node:',
    ],
    correctOptionIndex: 1,
    explanation:
      'Native ESM resolution in Node.js requires explicit file extensions (e.g., ./app.js) for relative imports.',
    category: 'Node.js',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'node-03',
    questionText:
      'Which built-in Node.js mechanism is designed to handle large files piece by piece without loading the entire file into memory?',
    options: ['Streams', 'Global timers', 'Cluster workers', 'StringDecoder'],
    correctOptionIndex: 0,
    explanation:
      'Node.js streams process data in chunks, keeping memory consumption low when reading or writing large payloads.',
    category: 'Node.js',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'node-04',
    questionText:
      'Why should CPU-intensive synchronous work (such as large bcrypt hashing synchronously or heavy loops) be avoided on the Node.js main thread?',
    options: [
      'Node.js throws a SyntaxError if a function runs longer than 5ms',
      'It blocks the single event loop thread, stalling all concurrent incoming requests and timers',
      'It corrupts environment variables in process.env',
      'It forces npm to reinstall dependencies',
    ],
    correctOptionIndex: 1,
    explanation:
      'JavaScript execution on the Node.js main thread is single-threaded; long synchronous tasks block the event loop from handling other clients.',
    category: 'Node.js',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'node-05',
    questionText:
      'Which Node.js module provides cryptographically strong pseudorandom bytes suitable for generating tokens or secrets?',
    options: ['node:math', 'node:crypto', 'node:os', 'node:querystring'],
    correctOptionIndex: 1,
    explanation:
      'node:crypto (e.g., crypto.randomBytes or crypto.randomUUID) uses a CSPRNG, unlike Math.random() which is not cryptographically secure.',
    category: 'Node.js',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'node-06',
    questionText:
      'What does stream.pipeline() provide compared to chaining readable.pipe(writable) directly in Node.js?',
    options: [
      'Automatic JSON schema validation of every chunk',
      'Centralized error propagation and proper stream cleanup/destruction if any stream in the chain fails',
      'Automatic horizontal scaling across multiple servers',
      'Built-in HTTP cookie encryption',
    ],
    correctOptionIndex: 1,
    explanation:
      'pipeline() forwards errors across all streams in the chain and destroys streams properly on failure or completion, preventing descriptor leaks.',
    category: 'Node.js',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'node-07',
    questionText:
      'Why does a Node.js process handle SIGTERM and SIGINT during production shutdown?',
    options: [
      'To restart the operating system kernel',
      'To stop accepting new connections, finish in-flight requests, and close database connections gracefully',
      'To bypass Express authentication middleware',
      'To flush DNS caches before booting',
    ],
    correctOptionIndex: 1,
    explanation:
      'Graceful shutdown closes the HTTP server and database connections cleanly when process managers or orchestrators send SIGTERM/SIGINT.',
    category: 'Node.js',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'node-08',
    questionText:
      'What is the role of the libuv thread pool in Node.js?',
    options: [
      'Executing every Express route handler in parallel',
      'Handling blocking OS/native operations like fs I/O, certain crypto calls, zlib, and dns.lookup off the main event loop',
      'Rendering React JSX on the client browser',
      'Storing MongoDB documents in local RAM',
    ],
    correctOptionIndex: 1,
    explanation:
      'libuv maintains a background worker pool (default 4 threads, UV_THREADPOOL_SIZE) for operations without non-blocking OS kernel primitives.',
    category: 'Node.js',
    difficulty: 'hard',
    isActive: true,
  },
  {
    seedKey: 'node-09',
    questionText:
      'What is the behavioral difference between dns.lookup() and dns.resolve4() / dns.resolveSrv() in Node.js?',
    options: [
      'dns.lookup() uses the OS getaddrinfo resolver on the libuv thread pool, whereas dns.resolve* sends network DNS queries using c-ares and dns.setServers()',
      'dns.resolveSrv() only reads /etc/hosts and never touches DNS servers',
      'dns.lookup() ignores the hosts file while dns.resolve4() reads it',
      'There is no difference; both call the exact same OS syscall',
    ],
    correctOptionIndex: 0,
    explanation:
      'dns.lookup() delegates to the OS resolver via libuv threads, while dns.resolve*() uses c-ares directly over the network and respects dns.setServers().',
    category: 'Node.js',
    difficulty: 'hard',
    isActive: true,
  },
  {
    seedKey: 'node-10',
    questionText:
      'In Node.js, what happens when an EventEmitter emits an "error" event with no attached listener?',
    options: [
      'The event is silently ignored',
      'Node.js throws the error as an uncaught exception, which can crash the process',
      'The EventEmitter automatically retries the last operation',
      'Node.js converts the event into a console.warn message',
    ],
    correctOptionIndex: 1,
    explanation:
      'EventEmitter treats "error" specially: if no listener is registered for "error", emitting it throws the error and can terminate the process.',
    category: 'Node.js',
    difficulty: 'medium',
    isActive: true,
  },

  // =========================================================================
  // Express.js (6 questions)
  // =========================================================================
  {
    seedKey: 'express-01',
    questionText:
      'In Express.js, what distinguishes an error-handling middleware from regular route middleware?',
    options: [
      'It must be registered before all routes',
      'It accepts four parameters: (err, req, res, next)',
      'It only runs for HTTP POST requests',
      'It automatically restarts the server on uncaught exceptions',
    ],
    correctOptionIndex: 1,
    explanation:
      'Express identifies error-handling middleware specifically by its four-argument signature (err, req, res, next).',
    category: 'Express.js',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'express-02',
    questionText:
      'Why is Helmet middleware commonly added to Express applications?',
    options: [
      'To compress JSON responses with gzip',
      'To set security-related HTTP response headers',
      'To manage MongoDB connection pooling',
      'To parse multipart form-data uploads',
    ],
    correctOptionIndex: 1,
    explanation:
      'Helmet helps protect Express apps by setting HTTP headers such as Content-Security-Policy, X-Content-Type-Options, and Frameguard.',
    category: 'Express.js',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'express-03',
    questionText:
      'What must be configured on both Express CORS middleware and Axios when authenticating with HTTP-only cookies across origins?',
    options: [
      'Access-Control-Allow-Origin: * and localStorage.setItem',
      'cors({ origin: exactOrigin, credentials: true }) and withCredentials: true',
      'Disabling HTTPS and sending cookies in URL query parameters',
      'Setting Content-Type: text/plain on all requests',
    ],
    correctOptionIndex: 1,
    explanation:
      'Browsers reject wildcard origins with credentials; the server must specify an explicit origin with credentials: true and the client must send withCredentials: true.',
    category: 'Express.js',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'express-04',
    questionText:
      'Why is app.set("trust proxy", 1) configured in an Express app deployed behind a single reverse proxy like Render or Nginx?',
    options: [
      'To disable TLS verification between client and proxy',
      'So Express reads X-Forwarded-For / X-Forwarded-Proto from that proxy for accurate client IP rate limiting and req.secure',
      'To cache all GET responses in browser memory',
      'To forward database queries to an external proxy',
    ],
    correctOptionIndex: 1,
    explanation:
      'Without trust proxy, req.ip reflects the reverse proxy IP rather than the client IP, causing shared rate-limit buckets across all users.',
    category: 'Express.js',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'express-05',
    questionText:
      'Why should express.json({ limit: "100kb" }) set an explicit payload size limit on API endpoints?',
    options: [
      'To force JSON keys to be sorted alphabetically',
      'To protect server memory and event loop parsing time against oversized payload denial-of-service requests',
      'To automatically compress JSON responses smaller than 100kb',
      'To allow binary file uploads inside JSON strings',
    ],
    correctOptionIndex: 1,
    explanation:
      'Bounding request body size prevents attackers from exhausting memory or CPU by sending multi-megabyte JSON payloads.',
    category: 'Express.js',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'express-06',
    questionText:
      'In Express, why does middleware order matter when mounting a 404 handler and global error handler?',
    options: [
      'Express executes middleware in registration order, so 404 and error handlers must come after all route definitions',
      'Error handlers only run if placed before express.json()',
      '404 handlers automatically intercept valid routes if placed at the bottom',
      'Express sorts middleware alphabetically by function name',
    ],
    correctOptionIndex: 0,
    explanation:
      'Express evaluates middleware sequentially; unmatched requests fall through to the 404 handler, and errors passed to next(err) flow down to the error handler.',
    category: 'Express.js',
    difficulty: 'hard',
    isActive: true,
  },

  // =========================================================================
  // MongoDB (8 questions)
  // =========================================================================
  {
    seedKey: 'mongo-01',
    questionText:
      'In Mongoose, what does setting select: false on a schema field such as password accomplish?',
    options: [
      'It prevents the field from being stored in MongoDB',
      'It encrypts the field automatically with AES-256',
      'It excludes the field from query results by default unless explicitly requested',
      'It marks the field as read-only in Express routes',
    ],
    correctOptionIndex: 2,
    explanation:
      'select: false omits the field from standard Mongoose queries unless explicitly included via .select("+password").',
    category: 'MongoDB',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'mongo-02',
    questionText:
      'How does a MongoDB partial unique index help enforce at most one active exam attempt per user?',
    options: [
      'It deletes completed attempts automatically after 24 hours',
      'It enforces uniqueness on userId only when status equals "in_progress"',
      'It locks the entire collection during every write operation',
      'It prevents users from ever retaking an exam after submission',
    ],
    correctOptionIndex: 1,
    explanation:
      'A partial unique index on { userId: 1 } with partialFilterExpression { status: "in_progress" } allows many submitted attempts while blocking concurrent active ones.',
    category: 'MongoDB',
    difficulty: 'hard',
    isActive: true,
  },
  {
    seedKey: 'mongo-03',
    questionText:
      'In MongoDB / Mongoose, what is the purpose of embedding question snapshots inside an Attempt document instead of only referencing Question IDs?',
    options: [
      'To reduce the number of collections allowed in MongoDB Atlas',
      'To preserve exact exam questions, options, and answers even if the question bank is later edited',
      'To allow students to edit question text during an exam',
      'To bypass schema validation on nested arrays',
    ],
    correctOptionIndex: 1,
    explanation:
      'Snapshotting ensures historical and active attempts stay immutable and consistent when administrators update or delete questions.',
    category: 'MongoDB',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'mongo-04',
    questionText:
      'In a MongoDB compound index { userId: 1, createdAt: -1 }, which query benefits most from the ESR (Equality, Sort, Range) rule?',
    options: [
      'Finding documents sorted by createdAt descending without filtering by userId',
      'Filtering by userId equality and sorting by createdAt descending',
      'Performing a case-insensitive regex search on an unrelated text field',
      'Updating documents filtered only by _id',
    ],
    correctOptionIndex: 1,
    explanation:
      'Leading with the equality field (userId) followed by the sort field (createdAt) allows MongoDB to satisfy both filter and sort order directly via the index.',
    category: 'MongoDB',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'mongo-05',
    questionText:
      'What is the purpose of calling .lean() on a read-only Mongoose query?',
    options: [
      'It deletes unused fields from MongoDB storage',
      'It returns plain JavaScript objects instead of full hydrated Mongoose documents, reducing memory and CPU overhead',
      'It automatically creates missing indexes in MongoDB',
      'It skips authentication checks on the query',
    ],
    correctOptionIndex: 1,
    explanation:
      '.lean() bypasses Mongoose document hydration, getters, and change-tracking overhead, making read-only endpoints and aggregations faster.',
    category: 'MongoDB',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'mongo-06',
    questionText:
      'Why does findOneAndUpdate({ _id, status: "in_progress", __v }, { $set: ..., $inc: { __v: 1 } }) prevent lost-update race conditions?',
    options: [
      'It pauses all MongoDB client connections for 60 seconds',
      'It performs an atomic compare-and-swap check inside MongoDB so only one concurrent writer matching the version and status can succeed',
      'It converts MongoDB into a single-file SQLite database',
      'It caches the previous document in browser cookies',
    ],
    correctOptionIndex: 1,
    explanation:
      'Single-document operations in MongoDB are atomic; matching both status and version (__v) ensures concurrent modifiers cannot overwrite each other.',
    category: 'MongoDB',
    difficulty: 'hard',
    isActive: true,
  },
  {
    seedKey: 'mongo-07',
    questionText:
      'Why should user-supplied search strings be escaped before passing them to MongoDB $regex queries?',
    options: [
      'MongoDB rejects alphabetic characters inside $regex',
      'Unescaped regex metacharacters can cause syntax errors or ReDoS (regular expression denial of service)',
      '$regex automatically converts strings into ObjectIds',
      'Escaping enables full-text stem indexing',
    ],
    correctOptionIndex: 1,
    explanation:
      'Escaping regex metacharacters ensures literal matching and mitigates catastrophic backtracking (ReDoS) from crafted patterns.',
    category: 'MongoDB',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'mongo-08',
    questionText:
      'When using a Mongoose sparse unique index (e.g., { seedKey: 1 }, { unique: true, sparse: true }), what happens for documents where seedKey is omitted?',
    options: [
      'MongoDB rejects the second document with a duplicate key error for null',
      'Documents without the field are excluded from the index, allowing multiple documents to omit seedKey while enforcing uniqueness when present',
      'Mongoose automatically generates a random UUID for seedKey',
      'The field becomes hidden from admin queries',
    ],
    correctOptionIndex: 1,
    explanation:
      'A sparse index only indexes documents containing the indexed field, so documents omitting seedKey do not collide on uniqueness.',
    category: 'MongoDB',
    difficulty: 'hard',
    isActive: true,
  },

  // =========================================================================
  // HTTP & REST APIs (6 questions)
  // =========================================================================
  {
    seedKey: 'rest-01',
    questionText:
      'Which HTTP status code is most appropriate when a client attempts to register with an email address that already exists?',
    options: ['200 OK', '204 No Content', '409 Conflict', '503 Service Unavailable'],
    correctOptionIndex: 2,
    explanation:
      '409 Conflict indicates that the request could not be completed due to a conflict with the current state of the target resource (duplicate email).',
    category: 'HTTP & REST APIs',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'rest-02',
    questionText:
      'What is the key semantic difference between HTTP PUT and HTTP PATCH in REST APIs?',
    options: [
      'PUT is used for partial updates, whereas PATCH creates new resources',
      'PUT replaces the entire resource representation, whereas PATCH applies partial updates',
      'PATCH is cacheable by default while PUT is not',
      'PUT cannot accept a JSON request body',
    ],
    correctOptionIndex: 1,
    explanation:
      'PUT replaces a target resource completely, while PATCH modifies only the specified fields of an existing resource.',
    category: 'HTTP & REST APIs',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'rest-03',
    questionText:
      'What distinguishes HTTP 401 Unauthorized from HTTP 403 Forbidden in API design?',
    options: [
      '401 means the server crashed; 403 means rate limit exceeded',
      '401 indicates missing or invalid authentication credentials; 403 indicates the authenticated caller lacks permission for the resource',
      '401 is only for GET requests; 403 is only for POST requests',
      '401 and 403 are identical and interchangeable',
    ],
    correctOptionIndex: 1,
    explanation:
      '401 means the client is unauthenticated or provided invalid credentials, whereas 403 means identity is known but authorization is denied.',
    category: 'HTTP & REST APIs',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'rest-04',
    questionText:
      'Why should HTTP GET endpoints never trigger state-changing mutations like creating or submitting an exam?',
    options: [
      'Browsers cannot parse JSON from GET responses',
      'GET is defined as safe and idempotent; prefetching, caching, crawlers, or links could trigger unintended mutations',
      'GET requests cannot carry HTTP-only cookies',
      'Express disables req.params on GET routes',
    ],
    correctOptionIndex: 1,
    explanation:
      'HTTP semantics specify GET as safe (read-only); caches, link prefetchers, and CSRF-prone image tags can issue GET requests automatically.',
    category: 'HTTP & REST APIs',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'rest-05',
    questionText:
      'Which HTTP status code and header pattern is standard when an API enforces rate limiting?',
    options: [
      '429 Too Many Requests with RateLimit / Retry-After headers',
      '301 Moved Permanently with Location header',
      '202 Accepted with Cache-Control: public',
      '415 Unsupported Media Type',
    ],
    correctOptionIndex: 0,
    explanation:
      'HTTP 429 Too Many Requests signals rate-limit exhaustion, accompanied by standard RateLimit or Retry-After headers so clients know when to retry.',
    category: 'HTTP & REST APIs',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'rest-06',
    questionText:
      'Why should list endpoints enforce both page and upper-bounded limit parameters (e.g., max 50 or 100 items)?',
    options: [
      'MongoDB cannot sort more than 10 documents at once',
      'Bounded pagination prevents a client from requesting millions of rows in one call and exhausting memory/bandwidth',
      'React Router crashes if an array has more than 20 items',
      'HTTP/1.1 forbids JSON arrays longer than 100 elements',
    ],
    correctOptionIndex: 1,
    explanation:
      'Unbounded list queries allow trivial resource exhaustion (API4:2023 Unrestricted Resource Consumption); capping page size bounds query cost and payload size.',
    category: 'HTTP & REST APIs',
    difficulty: 'hard',
    isActive: true,
  },

  // =========================================================================
  // Authentication & API Security (6 questions)
  // =========================================================================
  {
    seedKey: 'sec-01',
    questionText:
      'Why is storing JWTs in HTTP-only cookies generally safer against XSS than storing them in localStorage?',
    options: [
      'HTTP-only cookies cannot be read by client-side JavaScript via document.cookie',
      'HTTP-only cookies are automatically encrypted by React Router',
      'localStorage is cleared every time the user navigates between routes',
      'HTTP-only cookies bypass server-side signature verification',
    ],
    correctOptionIndex: 0,
    explanation:
      'Cookies flagged HttpOnly are inaccessible to JavaScript, protecting session tokens from being exfiltrated if an XSS vulnerability occurs.',
    category: 'Authentication & API Security',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'sec-02',
    questionText:
      'Why should an authentication endpoint return a generic error message such as "Invalid email or password" instead of specifying which field failed?',
    options: [
      'To reduce the size of HTTP response headers',
      'To prevent attackers from enumerating valid user email addresses',
      'Because Express cannot serialize field-specific error messages',
      'To improve database query indexing performance',
    ],
    correctOptionIndex: 1,
    explanation:
      'Generic login failure messages prevent user enumeration attacks by not revealing whether an email is registered.',
    category: 'Authentication & API Security',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'sec-03',
    questionText:
      'What is the difference between Authentication (AuthN) and Authorization (AuthZ) in API security?',
    options: [
      'AuthN checks user permissions on a resource; AuthZ hashes passwords',
      'AuthN verifies who the caller is; AuthZ verifies whether that authenticated identity is permitted to perform an action on a resource',
      'AuthN runs only on the frontend; AuthZ runs only in the database',
      'They are synonyms for JWT signing',
    ],
    correctOptionIndex: 1,
    explanation:
      'Authentication establishes identity (e.g., verifying a valid JWT/session), while authorization enforces role and object ownership rules.',
    category: 'Authentication & API Security',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'sec-04',
    questionText:
      'What vulnerability occurs if GET /api/exams/:attemptId/result checks only whether the user is logged in, without checking attempt.userId === req.user._id?',
    options: [
      'Server-Side Request Forgery (SSRF)',
      'Broken Object Level Authorization (BOLA / IDOR)',
      'DNS Rebinding',
      'Clickjacking',
    ],
    correctOptionIndex: 1,
    explanation:
      'Failing to verify object ownership lets any authenticated user access another user’s attempt or result by supplying its ID (OWASP API1:2023 BOLA / IDOR).',
    category: 'Authentication & API Security',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'sec-05',
    questionText:
      'How can an attacker exploit an unvalidated MongoDB login query such as User.findOne({ email: req.body.email, password: req.body.password })?',
    options: [
      'By sending JSON operator objects like { "$ne": null } instead of strings to bypass equality matching (NoSQL injection)',
      'By adding extra whitespace to the URL path',
      'By setting Accept-Language to wildcard',
      'By sending an empty OPTIONS request',
    ],
    correctOptionIndex: 0,
    explanation:
      'If req.body fields are not strictly validated as strings, JSON objects containing MongoDB operators ($ne, $gt) can alter query semantics.',
    category: 'Authentication & API Security',
    difficulty: 'hard',
    isActive: true,
  },
  {
    seedKey: 'sec-06',
    questionText:
      'Why does bcrypt include a per-password salt and a configurable work factor (cost)?',
    options: [
      'To allow fast plaintext password recovery for support teams',
      'To defend against rainbow tables and slow down brute-force cracking attempts',
      'To compress password hashes to 16 bytes',
      'To make JWT tokens valid across multiple domains',
    ],
    correctOptionIndex: 1,
    explanation:
      'Unique salts defeat precomputed rainbow tables, and bcrypt’s adaptive cost factor increases the computational expense of brute-force guessing.',
    category: 'Authentication & API Security',
    difficulty: 'medium',
    isActive: true,
  },

  // =========================================================================
  // Backend fundamentals (6 questions)
  // =========================================================================
  {
    seedKey: 'backend-01',
    questionText:
      'Why do APIs apply stricter rate limits to login and registration routes than to general read endpoints?',
    options: [
      'To reduce TLS certificate size',
      'To mitigate credential stuffing, brute-force password guessing, and automated account creation abuse',
      'Because POST requests cannot use HTTP keep-alive',
      'To force clients to use GET for login',
    ],
    correctOptionIndex: 1,
    explanation:
      'Authentication endpoints are high-value targets for brute-force and credential stuffing attacks, requiring tighter rate thresholds.',
    category: 'Backend fundamentals',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'backend-02',
    questionText:
      'Why must backend APIs enforce strict field allowlists (avoiding direct spread of req.body into database updates) even when frontend forms only send allowed fields?',
    options: [
      'Browsers strip unknown fields automatically unless allowlisted',
      'Attackers can craft direct HTTP requests with extra fields like role="admin" or score=100 (mass assignment)',
      'Mongoose crashes if an object has more than 3 keys',
      'Allowlists compress JSON payloads in transit',
    ],
    correctOptionIndex: 1,
    explanation:
      'API clients can bypass UI forms and send arbitrary JSON properties; explicit schema parsing and field allowlists prevent mass assignment.',
    category: 'Backend fundamentals',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'backend-03',
    questionText:
      'In a timed online examination system, why must the backend persist expiresAt and enforce it on every request instead of trusting a frontend timer?',
    options: [
      'Frontend JavaScript timers cannot display seconds accurately',
      'Client-side state and clocks can be manipulated or reset by refreshing or modifying requests',
      'Browsers pause all HTTP requests whenever setInterval is used',
      'MongoDB cannot store timestamps created in React',
    ],
    correctOptionIndex: 1,
    explanation:
      'Client code runs in an untrusted environment; authoritative server timestamps prevent tampering, refresh resets, and late submissions.',
    category: 'Backend fundamentals',
    difficulty: 'medium',
    isActive: true,
  },
  {
    seedKey: 'backend-04',
    questionText:
      'How does an atomic conditional update (e.g., transitioning status from "in_progress" to "submitted") protect exam finalization?',
    options: [
      'It allows two simultaneous submit requests to average their scores',
      'It ensures only one request can win the state transition, preventing duplicate finalization races',
      'It disables database indexes during exam submission',
      'It converts all unanswered questions into correct answers',
    ],
    correctOptionIndex: 1,
    explanation:
      'An atomic compare-and-set transition ensures concurrent submit or auto-expiry requests cannot finalize or overwrite results twice.',
    category: 'Backend fundamentals',
    difficulty: 'hard',
    isActive: true,
  },
  {
    seedKey: 'backend-05',
    questionText:
      'Why should production API error handlers return generic 500 messages to clients while logging detailed diagnostics server-side with a request ID?',
    options: [
      'Generic messages make HTTP responses invalid JSON',
      'Returning stack traces or internal errors leaks architecture/database details to attackers, while request IDs let operators correlate logs safely',
      'Node.js cannot serialize Error objects in development',
      'Clients automatically retry any response containing a stack trace',
    ],
    correctOptionIndex: 1,
    explanation:
      'Hiding stack traces in production prevents information disclosure while request correlation IDs allow engineers to trace failures securely.',
    category: 'Backend fundamentals',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'backend-06',
    questionText:
      'Why are append-only security audit logs intentionally separated from mutable application records and excluded from standard update/delete APIs?',
    options: [
      'Because MongoDB collections cannot store more than 1,000 updates',
      'To preserve tamper-evident accountability and non-repudiation for security-sensitive actions',
      'To disable Mongoose schema validation on timestamps',
      'To allow students to edit their own login history',
    ],
    correctOptionIndex: 1,
    explanation:
      'Append-only audit trails prevent attackers or compromised accounts from erasing evidence of unauthorized actions or administrative changes.',
    category: 'Backend fundamentals',
    difficulty: 'hard',
    isActive: true,
  },
];
