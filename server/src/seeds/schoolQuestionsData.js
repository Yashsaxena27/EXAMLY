export const SCHOOL_SEED_QUESTIONS = [
  // =========================================================================
  // Mathematics (5 questions)
  // =========================================================================
  {
    seedKey: 'school-math-01',
    questionText: 'What is the value of 2 + 2?',
    options: ['3', '4', '5', '6'],
    correctOptionIndex: 1,
    explanation: 'Adding 2 and 2 equals 4.',
    category: 'Class 10 - Mathematics',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'school-math-02',
    questionText: 'Solve for x in the equation: 2x + 4 = 10.',
    options: ['2', '3', '4', '5'],
    correctOptionIndex: 1,
    explanation:
      'Subtract 4 from both sides to get 2x = 6, then divide by 2 to get x = 3.',
    category: 'Class 10 - Mathematics',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'school-math-03',
    questionText: 'What is the sum of the interior angles of a triangle?',
    options: ['90 degrees', '180 degrees', '270 degrees', '360 degrees'],
    correctOptionIndex: 1,
    explanation:
      'The three interior angles of any Euclidean triangle always add up to 180 degrees.',
    category: 'Class 10 - Mathematics',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'school-math-04',
    questionText: 'What is 25% of 200?',
    options: ['25', '40', '50', '75'],
    correctOptionIndex: 2,
    explanation:
      '25% equals one-fourth (25/100), and one-fourth of 200 is 50.',
    category: 'Class 12 - Mathematics',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'school-math-05',
    questionText: 'What is the square root of 144?',
    options: ['10', '11', '12', '14'],
    correctOptionIndex: 2,
    explanation:
      '12 multiplied by 12 equals 144, so the principal square root of 144 is 12.',
    category: 'Class 12 - Mathematics',
    difficulty: 'medium',
    isActive: true,
  },

  // =========================================================================
  // Science (5 questions)
  // =========================================================================
  {
    seedKey: 'school-sci-01',
    questionText: 'What is the chemical symbol for water?',
    options: ['CO2', 'H2O', 'O2', 'NaCl'],
    correctOptionIndex: 1,
    explanation:
      'A water molecule consists of two hydrogen atoms bonded to one oxygen atom (H2O).',
    category: 'Class 10 - Science',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'school-sci-02',
    questionText:
      'Which gas do green plants absorb from the air during photosynthesis?',
    options: ['Nitrogen', 'Carbon dioxide', 'Argon', 'Helium'],
    correctOptionIndex: 1,
    explanation:
      'Plants take in carbon dioxide and water using sunlight to produce glucose and release oxygen.',
    category: 'Class 10 - Science',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'school-sci-03',
    questionText:
      'Which planet in our solar system is known as the Red Planet?',
    options: ['Venus', 'Mars', 'Jupiter', 'Saturn'],
    correctOptionIndex: 1,
    explanation:
      'Mars appears reddish due to iron oxide (rust) on its surface.',
    category: 'Class 10 - Science',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'school-sci-04',
    questionText: 'What is the SI unit of electric current?',
    options: ['Volt', 'Ohm', 'Ampere', 'Watt'],
    correctOptionIndex: 2,
    explanation:
      'Electric current is measured in amperes (A), while voltage is in volts, resistance in ohms, and power in watts.',
    category: 'Class 12 - Science',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'school-sci-05',
    questionText:
      'What is the approximate pH value of pure neutral water at 25 degrees Celsius?',
    options: ['1', '5', '7', '14'],
    correctOptionIndex: 2,
    explanation:
      'On the pH scale (0 to 14), 7 is neutral; values below 7 are acidic and values above 7 are basic.',
    category: 'Class 12 - Science',
    difficulty: 'medium',
    isActive: true,
  },

  // =========================================================================
  // English (3 questions)
  // =========================================================================
  {
    seedKey: 'school-eng-01',
    questionText:
      'Which word correctly completes the sentence: "She ___ to school every morning."?',
    options: ['walk', 'walks', 'walking', 'walked to'],
    correctOptionIndex: 1,
    explanation:
      'With the singular third-person subject "She" in the simple present tense, the verb takes -s: "walks".',
    category: 'Class 10 - English',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'school-eng-02',
    questionText: 'What is the plural form of the noun "child"?',
    options: ['childs', 'childes', 'children', 'childrens'],
    correctOptionIndex: 2,
    explanation: '"Child" has an irregular plural form: "children".',
    category: 'Class 10 - English',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'school-eng-03',
    questionText: 'Which word is a synonym for "generous"?',
    options: ['Selfish', 'Kind-hearted', 'Angry', 'Lazy'],
    correctOptionIndex: 1,
    explanation:
      '"Generous" means willing to give and share freely, which is closest in meaning to "Kind-hearted".',
    category: 'Class 12 - English',
    difficulty: 'easy',
    isActive: true,
  },

  // =========================================================================
  // General Knowledge (3 questions)
  // =========================================================================
  {
    seedKey: 'school-gk-01',
    questionText: 'What is the capital city of India?',
    options: ['Mumbai', 'Kolkata', 'New Delhi', 'Chennai'],
    correctOptionIndex: 2,
    explanation: 'New Delhi is the capital city of India.',
    category: 'Class 10 - General Knowledge',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'school-gk-02',
    questionText: 'How many continents are there on Earth?',
    options: ['5', '6', '7', '8'],
    correctOptionIndex: 2,
    explanation:
      'Earth has 7 continents: Asia, Africa, North America, South America, Antarctica, Europe, and Australia.',
    category: 'Class 10 - General Knowledge',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'school-gk-03',
    questionText:
      'Who wrote the national anthem of India, "Jana Gana Mana"?',
    options: [
      'Bankim Chandra Chatterjee',
      'Rabindranath Tagore',
      'Sarojini Naidu',
      'Subramania Bharati',
    ],
    correctOptionIndex: 1,
    explanation:
      'Rabindranath Tagore composed "Jana Gana Mana", which was adopted as India’s national anthem.',
    category: 'Class 12 - General Knowledge',
    difficulty: 'easy',
    isActive: true,
  },

  // =========================================================================
  // Mixed School-Level Questions (4 questions)
  // =========================================================================
  {
    seedKey: 'school-mix-01',
    questionText: 'Which is the largest ocean on Earth?',
    options: [
      'Atlantic Ocean',
      'Indian Ocean',
      'Pacific Ocean',
      'Arctic Ocean',
    ],
    correctOptionIndex: 2,
    explanation: 'The Pacific Ocean is the largest and deepest ocean on Earth.',
    category: 'Class 10 - Social Studies',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'school-mix-02',
    questionText: 'In which year did India gain independence?',
    options: ['1942', '1945', '1947', '1950'],
    correctOptionIndex: 2,
    explanation: 'India gained independence on August 15, 1947.',
    category: 'Class 10 - Social Studies',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'school-mix-03',
    questionText:
      'If a rectangle has a length of 8 cm and a width of 5 cm, what is its area?',
    options: ['13 sq cm', '26 sq cm', '40 sq cm', '80 sq cm'],
    correctOptionIndex: 2,
    explanation:
      'The area of a rectangle is length multiplied by width: 8 cm x 5 cm = 40 sq cm.',
    category: 'Class 12 - Mathematics',
    difficulty: 'easy',
    isActive: true,
  },
  {
    seedKey: 'school-mix-04',
    questionText:
      'Which organ in the human body pumps blood throughout the circulatory system?',
    options: ['Lungs', 'Heart', 'Liver', 'Kidney'],
    correctOptionIndex: 1,
    explanation:
      'The heart contracts rhythmically to pump blood through blood vessels.',
    category: 'Class 12 - Science',
    difficulty: 'easy',
    isActive: true,
  },
];
