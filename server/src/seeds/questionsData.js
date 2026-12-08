export const SEED_QUESTIONS = [
  {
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
    category: 'Express',
    difficulty: 'easy',
    isActive: true,
  },
  {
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
    category: 'Express',
    difficulty: 'easy',
    isActive: true,
  },
  {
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
    category: 'Express',
    difficulty: 'medium',
    isActive: true,
  },
  {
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
    questionText:
      'Which HTTP status code is most appropriate when a client attempts to register with an email address that already exists?',
    options: ['200 OK', '204 No Content', '409 Conflict', '503 Service Unavailable'],
    correctOptionIndex: 2,
    explanation:
      '409 Conflict indicates that the request could not be completed due to a conflict with the current state of the target resource (duplicate email).',
    category: 'REST APIs',
    difficulty: 'easy',
    isActive: true,
  },
  {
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
    category: 'REST APIs',
    difficulty: 'easy',
    isActive: true,
  },
  {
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
    category: 'REST APIs',
    difficulty: 'medium',
    isActive: true,
  },
  {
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
    category: 'Backend Concepts',
    difficulty: 'medium',
    isActive: true,
  },
  {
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
    category: 'Backend Concepts',
    difficulty: 'medium',
    isActive: true,
  },
  {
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
    category: 'Backend Concepts',
    difficulty: 'medium',
    isActive: true,
  },
  {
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
    category: 'Backend Concepts',
    difficulty: 'hard',
    isActive: true,
  },
];
