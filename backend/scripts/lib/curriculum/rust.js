/**
 * Rust Programming
 *
 * A systems language course ordered around the ideas that actually make Rust
 * different: ownership first, then types, then programs that do real work,
 * then concurrency and production concerns.
 */

const q = (prompt, correct, wrong, explanation) => ({ prompt, correct, wrong, explanation });

const t = (lead, objectives, sections, example, mistakes, practice, summary, questions) => ({
  lead,
  objectives,
  sections,
  example,
  mistakes,
  practice,
  summary,
  questions,
});

const topics = {
  'why-rust': t(
    'Rust gives you control over memory and threads without a garbage collector. This lesson explains the trade-offs behind that design, so the syntax later in the course has a reason rather than just a rule.',
    [
      'Explain what Rust promises about memory and data races',
      'Describe where Rust fits compared with Go, C++ and scripting languages',
      'Recognise the learning curve created by compile-time checks',
    ],
    [
      ['Safety without a garbage collector', 'Most languages choose between manual memory management, which is fast but easy to get wrong, and a garbage collector, which is convenient but pauses the program and adds runtime overhead. Rust takes a third path: the compiler tracks who owns each value and frees it when the owner goes out of scope. There is no pause, no reference counting on every assignment and no double free. The cost is that the compiler rejects programs that other languages would accept and fail at runtime. That rejection is the point: a use-after-free that would be a security incident in C becomes a compile error with a suggested fix.'],
      ['Where Rust earns its place', 'Rust is strongest where performance and predictability matter: command-line tools, web servers with high concurrency, embedded devices, game engines and the parts of a system that talk to operating system APIs. It is a poor first language if your goal is to ship a small website this week, but an excellent second language because it makes the hidden costs of your first language visible. The tooling is part of the deal: Cargo builds, tests, documents and fetches dependencies with one consistent interface, so a project works the same way on every machine.'],
    ],
    {
      lang: 'bash',
      code: `rustc --version\ncargo --version\ncargo new hello_rust\ncd hello_rust && cargo run`,
      output: 'Hello, world!',
      explain: 'Cargo creates the project, compiles it and runs the binary. You do not write a build script.',
    },
    [
      'Expecting Rust to behave like a garbage-collected language and fighting the borrow checker instead of learning from it.',
      'Choosing Rust for a quick prototype where a scripting language would deliver the result faster.',
    ],
    {
      prompt: 'Install the toolchain, create a project and change the greeting to include your name.',
      steps: ['Run cargo new hello_rust.', 'Edit src/main.rs.', 'Run cargo run and confirm the output.'],
    },
    [
      'Rust moves memory safety checks to compile time.',
      'Cargo is the build tool and package manager.',
      'The strict compiler is a trade-off for predictable performance.',
    ],
    [
      q('What does Rust use to manage memory without a garbage collector?', 'Ownership and borrowing checked at compile time', ['A reference-counting pass on every line', 'A background collector thread', 'Manual free() calls'], 'The compiler inserts drops at scope end and rejects invalid uses.'),
      q('Which task is Rust least likely to be chosen for?', 'A quick prototype that needs to ship today', ['A high-throughput proxy', 'An embedded sensor driver', 'A command-line tool'], 'Faster-to-write languages win when time matters more than control.'),
    ],
  ),

  'variables-and-types': t(
    'Rust is statically typed, but the compiler infers most types for you. Variables are immutable by default, which makes intent visible and removes a whole class of accidental mutation.',
    [
      'Declare variables with let and opt into mutation with mut',
      'Name the scalar and compound types you will use daily',
      'Use type inference without hiding meaning from readers',
    ],
    [
      ['Immutable by default', 'When you write let x = 5, x cannot be reassigned. That is not a limitation of the language but a signal to readers: a plain binding will never change, so any later use can be understood without scanning the function. Add mut only when the value truly needs to change, such as a counter in a loop. Shadowing is different from mutation: a second let with the same name creates a new binding, often used to convert a value from one type to another while keeping the useful name.'],
      ['Scalars and compounds', 'Rust has integers and floats, booleans, characters and the unit type. Integer types carry their width, such as i32 or u8, which matters for overflow and for interoperability with file formats and network protocols. The two compound types are tuples and arrays. Tuples group a fixed number of values of possibly different types; arrays hold a fixed number of values of the same type. Both have a length known at compile time, so the compiler can place them on the stack and reason about their size.'],
    ],
    {
      lang: 'rust',
      code: `fn main() {\n    let name = "Ada";\n    let mut visits = 1;\n    visits += 1;\n    let (city, code) = ("Lagos", 234);\n    println!("{} from {} (+{}): {}", name, city, code, visits);\n}`,
      output: 'Ada from Lagos (+234): 2',
      explain: 'mut permits the counter change; the tuple groups two related values of different types.',
    },
    [
      'Adding mut everywhere to silence compiler errors instead of questioning the design.',
      'Assuming an array can grow like a JavaScript array; its length is fixed.',
    ],
    {
      prompt: 'Create a tuple holding a course name, lesson count and a boolean, then print each field.',
      steps: ['Declare the tuple with let.', 'Index it with .0, .1 and .2.', 'Print a formatted sentence.'],
    },
    [
      'Bindings are immutable unless marked mut.',
      'Shadowing creates a new binding rather than changing the old one.',
      'Arrays and tuples have compile-time-known sizes.',
    ],
    [
      q('What does mut allow in Rust?', 'Reassignment of a binding', ['A type change at runtime', 'A larger array', 'Access to private fields'], 'Without mut a second assignment is a compile error.'),
      q('Which compound type mixes different types in a fixed group?', 'A tuple', ['An array', 'A slice', 'A vector'], 'Arrays require one type; tuples do not.'),
    ],
  ),

  'control-flow': t(
    'Rust has familiar if, loop and while constructs, but expressions matter: most blocks return a value. Understanding expression-oriented syntax makes the rest of the language much shorter to read.',
    [
      'Use if expressions instead of ternary-style operators',
      'Write loops that return values with break',
      'Distinguish loop, while and for iteration',
    ],
    [
      ['Expressions return values', 'An if statement in Rust is an expression. The last line of each branch is its value, and all branches must produce the same type. That means you can assign the result directly: let label = if score >= 80 { "pass" } else { "retry" };. There is no C-style ternary operator because the if expression already fills that role. Blocks used as values are everywhere in Rust, including match arms and function bodies, so learning to see the last expression as the result removes a lot of confusion later.'],
      ['Loops with purpose', 'loop repeats forever until break, and break can carry a value out of the loop. while repeats while a condition holds, which is useful when you do not know the number of iterations in advance. for iterates over anything implementing IntoIterator, such as a range or every item in a vector. Range bounds are half-open by default, so 0..3 yields 0, 1 and 2. Prefer for when you can: it is shorter, avoids indexing mistakes and lets the compiler reason about the iteration.'],
    ],
    {
      lang: 'rust',
      code: `fn main() {\n    let score = 86;\n    let label = if score >= 80 { "pass" } else { "retry" };\n    let mut total = 0;\n    for day in 1..=7 {\n        total += day;\n    }\n    println!("{} after {} lessons", label, total);\n}`,
      output: 'pass after 28 lessons',
      explain: 'The if expression yields a value and the inclusive range sums to 28.',
    },
    [
      'Writing a final semicolon on the value you intended a block to return.',
      'Using while with an index over a vector where for would be clearer.',
    ],
    {
      prompt: 'Use a loop with a labelled break to find the first number divisible by both 3 and 5 above 100.',
      steps: ['Label the outer loop.', 'Iterate upwards.', 'Break with the found value and print it.'],
    },
    [
      'if is an expression whose branches must agree on type.',
      'break can return a value from loop.',
      'Use for whenever you can express the iteration directly.',
    ],
    [
      q('Why must if branches produce the same type?', 'The whole if expression has one result type', ['Rust forbids else blocks', 'Strings cannot be returned', 'Branches run in parallel'], 'A value needs a single type at the binding site.'),
      q('What does 1..=7 produce?', 'The integers 1 through 7 inclusive', ['1 through 6', 'Seven zeros', 'An infinite range'], 'The equals sign makes the upper bound inclusive.'),
    ],
  ),

  'functions': t(
    'Functions are the unit of reuse in Rust. Clear signatures, explicit types where inference is not enough, and small bodies make programs easier to test and easier for the compiler to check.',
    [
      'Write functions with parameters and return types',
      'Return values implicitly from the last expression',
      'Keep functions small and free of surprising side effects',
    ],
    [
      ['Signatures as documentation', 'A function signature states the name, the parameter types and the return type. Parameter types are required; the return type follows an arrow and can be omitted when the function returns the unit type. Because types are visible at the boundary, a reader can often understand a function without reading its body. That is valuable in a language where the compiler uses the same information to prove memory safety. Prefer descriptive names over comments that merely restate the signature.'],
      ['One job per function', 'A function that validates input, performs work and formats output is three functions pretending to be one. Splitting them makes each part testable and lets the compiler give more precise errors. Rust does not require functions to be declared before use, so you can order a file by concept rather than by call graph. Keep the happy path short and handle errors early with the question-mark operator once you reach the error-handling module.'],
    ],
    {
      lang: 'rust',
      code: `fn total_price(items: &[f64], tax: f64) -> f64 {\n    items.iter().sum::<f64>() * (1.0 + tax)\n}\n\nfn main() {\n    let prices = [19.99, 30.0];\n    println!("{:.2}", total_price(&prices, 0.2));\n}`,
      output: '59.99',
      explain: 'A slice parameter accepts arrays of any length; the body is one expression.',
    },
    [
      'Adding a semicolon after the expression you meant to return.',
      'Passing an owned Vec when a slice would avoid giving up ownership.',
    ],
    {
      prompt: 'Write a function that takes a slice of lesson minutes and returns the total hours as f64.',
      steps: ['Accept &[u32].', 'Sum and divide by 60.', 'Format to two decimals in main.'],
    },
    [
      'Parameter types are required; return types are explicit with ->.',
      'The last expression without a semicolon is the return value.',
      'Small functions are easier to test and reason about.',
    ],
    [
      q('How does a Rust function return a value implicitly?', 'The last expression has no semicolon', ['With a return keyword only', 'By naming the function after the type', 'By printing the value'], 'A trailing semicolon turns the expression into a statement.'),
      q('Why accept &[f64] instead of Vec<f64> when you only read?', 'A slice borrows the data without taking ownership', ['Slices are faster to allocate', 'Vectors cannot be iterated', 'Slices allow mutation'], 'Borrowing keeps the caller free to reuse the vector.'),
    ],
  ),

  ownership: t(
    'Ownership is Rust\'s central idea. Every value has one owner, and when that owner leaves scope the value is dropped. Moving and borrowing are the two ways code passes values around.',
    [
      'State the three ownership rules',
      'Predict when a move occurs and why the original binding becomes unusable',
      'Choose between moving and borrowing at a call site',
    ],
    [
      ['One owner, one drop', 'A value has exactly one owner at a time. Assigning it to another binding, passing it to a function or storing it in a collection moves ownership, and the original binding can no longer be used. When the owner goes out of scope, Rust calls drop and releases any heap memory the value held. This happens deterministically, without a collector, so destructors such as closing a file run at a predictable point. Types that implement Copy are the exception: integers and booleans are cheap to duplicate bit-for-bit, so assignment copies rather than moves.'],
      ['Borrowing instead of moving', 'A reference lets you use a value without taking ownership. Immutable references (&T) can coexist in any number, but a mutable reference (&mut T) must be the only active reference to that value. Those rules prevent data races and iterator invalidation at compile time. In practice, borrowing is what makes Rust pleasant: most functions should borrow their inputs, and only constructors or functions that need to store a value should take ownership.'],
    ],
    {
      lang: 'rust',
      code: `fn main() {\n    let name = String::from("Ada");\n    let borrowed = &name;\n    println!("{}", borrowed);\n    let moved = name;\n    // println!("{}", name); // use after move: compile error\n    println!("{}", moved);\n}`,
      output: 'Ada\\nAda',
      explain: 'A reference prints the value; assigning it to moved transfers ownership.',
    },
    [
      'Trying to use a String after passing it by value to a function.',
      'Holding a mutable reference and an immutable reference to the same value at once.',
    ],
    {
      prompt: 'Write a function that counts the characters in a &String without taking ownership, then call it twice.',
      steps: ['Accept &String.', 'Return s.chars().count().', 'Call it twice on the same variable.'],
    },
    [
      'Each value has one owner and is dropped when that owner leaves scope.',
      'Moving transfers ownership; Copy types are duplicated instead.',
      'References let you read or modify without owning.',
    ],
    [
      q('What happens when a String is assigned to another binding?', 'Ownership moves and the original binding is invalid', ['Both bindings own it', 'The string is copied on the heap', 'The original is dropped immediately'], 'Only Copy types are duplicated by assignment.'),
      q('How many mutable references to a value can be active?', 'Exactly one', ['As many as you like', 'Two', 'None'], 'Exclusive access is what prevents data races.'),
    ],
  ),

  slices: t(
    'Slices are views into a contiguous sequence. They let functions accept arrays, vectors and other buffers without caring which container the caller used.',
    [
      'Borrow a range of an array or vector as a slice',
      'Explain why slices carry a length at runtime',
      'Use slices to write flexible APIs',
    ],
    [
      ['A view, not a copy', 'Writing &numbers[1..4] borrows three elements from the array rather than allocating a new one. The resulting slice holds a pointer and a length, so a function receiving &[i32] works with any length. That is more general than taking an array reference, whose length is part of its type. A slice cannot be resized: growing the sequence requires a vector, which owns its buffer and can reallocate.'],
      ['Bounds and safety', 'Rust checks slice indices at runtime. An out-of-range index panics rather than reading adjacent memory, which turns a class of memory-safety bugs into a clear failure with a location. Range syntax is half-open unless you use ..=, and you can omit either bound to mean the start or the end. Because slices are borrowed views, the compiler ensures the backing storage outlives the slice itself, so a slice never dangles.'],
    ],
    {
      lang: 'rust',
      code: `fn main() {\n    let numbers = [10, 20, 30, 40, 50];\n    let middle = &numbers[1..4];\n    println!("{:?}", middle);\n    println!("total = {}", middle.iter().sum::<i32>());\n}`,
      output: '[20, 30, 40]\\ntotal = 90',
      explain: 'The slice borrows three elements; iter() works on any slice.',
    },
    [
      'Indexing past the end and assuming the result will be clipped.',
      'Returning a slice from a function whose backing value is local.',
    ],
    {
      prompt: 'Take a slice of the last three items of a vector and compute their average.',
      steps: ['Use a range starting at len()-3.', 'Sum with iter().', 'Divide by three as f64.'],
    },
    [
      'A slice is a borrowed view with a pointer and a length.',
      'Functions taking slices accept many container lengths.',
      'Out-of-range access panics instead of reading arbitrary memory.',
    ],
    [
      q('What does &numbers[1..4] include?', 'Elements at indices 1, 2 and 3', ['Indices 1 through 4', 'Only index 4', 'A copy of the whole array'], 'The upper bound of a half-open range is excluded.'),
      q('Why is &[i32] more flexible than &[i32; 5]?', 'It accepts slices of any length', ['It is mutable by default', 'It allocates a new buffer', 'It allows negative indices'], 'The length is not part of a slice reference type.'),
    ],
  ),

  structs: t(
    'Structs group related fields into a named type. They are the backbone of domain models in Rust, and deriving traits lets the compiler add printing, comparison and cloning for you.',
    [
      'Define and instantiate structs with named fields',
      'Use derive for common traits',
      'Add methods with impl blocks',
    ],
    [
      ['Named data', 'A struct declares field names and types, and an instance supplies a value for every field. Named fields make call sites readable: Course { title, lessons } communicates meaning in a way that a positional tuple cannot. Field init shorthand lets you write title when a variable of that name is in scope. Struct update syntax fills the remaining fields from another instance, which is useful when one record differs from a template in only one field.'],
      ['Methods and associated functions', 'An impl block attaches functions to a type. Methods take &self, &mut self or self as their first parameter; associated functions such as Course::new take no self and act like constructors. Deriving Debug enables {:?} printing, Clone creates an explicit copy, and PartialEq enables comparisons. These derives are not runtime magic: the compiler generates the implementation from the field definitions, so it stays correct when fields change.'],
    ],
    {
      lang: 'rust',
      code: `#[derive(Debug, Clone)]\nstruct Course { title: String, lessons: u32 }\n\nimpl Course {\n    fn hours(&self) -> f64 { self.lessons as f64 * 0.4 }\n}\n\nfn main() {\n    let rust = Course { title: String::from("Rust"), lessons: 16 };\n    println!("{:?}: {:.1}h", rust, rust.hours());\n}`,
      output: 'Course { title: "Rust", lessons: 16 }: 6.4h',
      explain: 'Debug derives a printable representation; hours borrows self.',
    },
    [
      'Cloning a large struct when borrowing would be enough.',
      'Forgetting to derive Debug and wondering why {:?} will not compile.',
    ],
    {
      prompt: 'Define a Student struct with name and score, add a method that returns a grade letter, and print it.',
      steps: ['Derive Debug.', 'Write impl with a &self method.', 'Print name and grade.'],
    },
    [
      'Structs give grouped data meaningful field names.',
      'Derives generate common trait implementations at compile time.',
      'Methods live in impl blocks and borrow self by default.',
    ],
    [
      q('What does #[derive(Debug)] provide?', 'A generated debug formatting implementation', ['Automatic serialization to JSON', 'A mutable field', 'A database connection'], 'It lets {:?} print the structure.'),
      q('What does a method with &self mean?', 'It borrows the instance without taking ownership', ['It requires ownership', 'It creates a new type', 'It is a static function'], 'The instance can be used again afterwards.'),
    ],
  ),

  enums: t(
    'Enums model a value that can be one of several variants. Rust enums can carry data, which makes them a precise alternative to loose strings or nullable fields.',
    [
      'Define enums with data-carrying variants',
      'Use Option instead of null sentinels',
      'Match exhaustively over variants',
    ],
    [
      ['Variants with data', 'An enum declares a closed set of possibilities. Each variant can carry a different payload, so Status::Draft carries nothing while Status::Published carries a timestamp. This is more expressive than a string plus optional fields because invalid combinations cannot be constructed. Adding a variant is a compile-time event: every match must be updated, which is exactly what you want when a new state appears in the business domain.'],
      ['Option is not null', 'Rust has no null. Option<T> is an enum with None and Some(T), and the compiler forces you to handle both cases before using the inner value. That removes an enormous category of runtime failures. Pattern matching with if let handles one interesting variant concisely, while match handles all of them. Use unwrap only in examples or when absence is a programmer error, never as a shortcut in production code.'],
    ],
    {
      lang: 'rust',
      code: `enum Status { Draft, Published(String) }\n\nfn label(status: &Status) -> String {\n    match status {\n        Status::Draft => String::from("not live"),\n        Status::Published(when) => format!("live since {}", when),\n    }\n}\n\nfn main() {\n    println!("{}", label(&Status::Published("Nov 29".into())));\n}`,
      output: 'live since Nov 29',
      explain: 'Each variant carries exactly the data it needs; match handles both.',
    },
    [
      'Representing state with magic strings and optional fields.',
      'Calling unwrap on Option in a path that can legitimately be None.',
    ],
    {
      prompt: 'Define an enum Delivery with Email and Sms variants carrying an address, then write a match that prints each.',
      steps: ['Declare the enum.', 'Write a match with both arms.', 'Call it with each variant.'],
    },
    [
      'Enums describe a closed set of possible states.',
      'Variants can carry their own payload.',
      'Option<T> replaces null and forces explicit handling.',
    ],
    [
      q('Why use an enum instead of a string for state?', 'Invalid states become unrepresentable and matches are checked', ['Enums are shorter to type', 'Strings cannot be compared', 'Enums avoid all allocations'], 'The compiler checks every variant at a match.'),
      q('Which enum replaces null in Rust?', 'Option<T>', ['Result<T, E>', 'Vec<T>', 'Box<T>'], 'None means absence; Some(value) means presence.'),
    ],
  ),

  'pattern-matching': t(
    'Pattern matching is how Rust takes values apart safely. Match expressions, if let and destructuring make control flow explicit and exhaustive.',
    [
      'Write exhaustive match expressions',
      'Destructure structs, tuples and enums in patterns',
      'Use guards and if let for focused cases',
    ],
    [
      ['Exhaustiveness as a feature', 'A match must cover every possible value of the type. That requirement is annoying once and helpful forever: when someone adds a variant, the compiler points at every place that needs a decision. The underscore pattern acts as a catch-all, but using it too often throws away that safety net. Prefer listing variants until the code really does treat all remaining cases identically.'],
      ['Binding and guards', 'Patterns can bind parts of a value to names, and a guard adds a condition after a match arm. Destructuring a tuple into (name, score) or a struct into its fields makes the shape of the data visible at the point of use. Combined with enums, this produces code that reads like the domain: one arm per business case, each with the data it needs already bound. The result of the whole match is a value, so it can be assigned directly like an if expression.'],
    ],
    {
      lang: 'rust',
      code: `enum Access { Guest, Student { lessons: u32 }, Admin }\n\nfn summary(a: &Access) -> &'static str {\n    match a {\n        Access::Guest => "read public pages",\n        Access::Student { lessons } if *lessons > 0 => "continue learning",\n        Access::Student { .. } => "enrol first",\n        Access::Admin => "manage the platform",\n    }\n}\n\nfn main() { println!("{}", summary(&Access::Student { lessons: 4 })); }`,
      output: 'continue learning',
      explain: 'A guard checks the bound value before the arm is selected.',
    },
    [
      'Using a catch-all arm that hides new enum variants.',
      'Expecting a guard to change the original value; it only filters.',
    ],
    {
      prompt: 'Match a Result<String, String>, printing the success value or the error with a prefix.',
      steps: ['Write match on the result.', 'Bind Ok(value) and Err(error).', 'Print both cases.'],
    },
    [
      'Matches are exhaustive unless you deliberately use a wildcard.',
      'Patterns bind the parts of a value you need.',
      'Guards add a condition without restructuring the match.',
    ],
    [
      q('What does a match guard do?', 'Adds a condition that must hold for the arm to run', ['Replaces the wildcard arm', 'Mutates the matched value', 'Sorts the variants'], 'Guards are evaluated after the pattern matches.'),
      q('Why is exhaustiveness useful?', 'New enum variants cause compile errors until handled', ['It makes matches faster', 'It removes the need for types', 'It allows null values'], 'Every case has an explicit decision.'),
    ],
  ),

  'error-handling': t(
    'Rust expects failures to be values. Result<T, E> makes errors part of the signature, and the question-mark operator keeps the happy path short without hiding the failure path.',
    [
      'Distinguish recoverable Result from unrecoverable panic',
      'Propagate errors with the ? operator',
      'Read and write functions returning Result',
    ],
    [
      ['Errors in the signature', 'A function that can fail returns Result<T, E>. Callers see that possibility in the type and must handle it, either by matching, by using ? to propagate, or by consciously calling expect. This is different from exceptions, which can be thrown from anywhere and are invisible until runtime. Because errors are values, they can be stored, transformed and tested like any other data.'],
      ['The question-mark operator', 'Inside a function returning Result, writing value? unwraps a success or returns the error immediately. That one character removes layers of nested matches from real programs. It works because the error type can be converted into the function\'s error type through From implementations. Use it when the caller is the right place to decide; handle the error locally only when you can genuinely recover, such as falling back to a default value.'],
    ],
    {
      lang: 'rust',
      code: `use std::fs;\n\nfn first_line(path: &str) -> Result<String, std::io::Error> {\n    let text = fs::read_to_string(path)?;\n    Ok(text.lines().next().unwrap_or("").to_string())\n}\n\nfn main() {\n    match first_line("notes.txt") {\n        Ok(line) => println!("{}", line),\n        Err(e) => println!("could not read file: {}", e),\n    }\n}`,
      output: 'could not read file: No such file or directory',
      explain: '? returns the read error; the caller decides how to report it.',
    },
    [
      'Calling unwrap in library code where the caller could recover.',
      'Returning Result but ignoring it with a semicolon.',
    ],
    {
      prompt: 'Write a function that parses a string into u32 and returns Result, then call it with both valid and invalid input.',
      steps: ['Use parse::<u32>().', 'Match Ok and Err in main.', 'Print a useful message for each.'],
    },
    [
      'Result<T, E> makes failure visible in a function signature.',
      '? propagates errors to the caller.',
      'panic! is for unrecoverable programmer errors.',
    ],
    [
      q('What does the ? operator do in a Result-returning function?', 'Returns the error early or yields the success value', ['Converts an error into a panic', 'Retries the operation', 'Ignored the error'], 'It is concise propagation, not handling.'),
      q('When is panic! appropriate?', 'When continuing would violate an invariant', ['For any file read failure', 'For invalid user input', 'For a network timeout'], 'Recoverable failures belong in Result.'),
    ],
  ),

  collections: t(
    'Vectors, strings and hash maps cover most everyday data storage. Knowing how they grow and borrow makes your programs predictable and avoids needless allocation.',
    [
      'Use Vec<T> for growable sequences',
      'Work with String and &str without repeated allocations',
      'Store keyed data in HashMap',
    ],
    [
      ['Vectors and growth', 'A Vec owns a contiguous heap buffer. push appends an item and may reallocate when capacity is exhausted, so the address of existing elements can change. Borrowing across a push is therefore rejected by the compiler, which is a good thing: the reference would otherwise dangle. You can reserve capacity up front when the final size is roughly known, and you can iterate with iter() or iter_mut() instead of indexing when you do not need the position.'],
      ['Strings and maps', 'String owns UTF-8 bytes and can grow; &str borrows a view into a string. Most functions should accept &str because it works with literals and owned strings alike. HashMap<K, V> stores keyed data with average constant-time lookup and requires keys to implement Eq and Hash. Iteration order is not stable, so never write code that depends on it. Insert returns the old value when a key already existed, which is useful for detecting replacements.'],
    ],
    {
      lang: 'rust',
      code: `use std::collections::HashMap;\n\nfn main() {\n    let mut scores: HashMap<&str, u32> = HashMap::new();\n    scores.insert("Ada", 92);\n    scores.insert("Ben", 76);\n    let total: u32 = scores.values().sum();\n    println!("{} learners, {} points", scores.len(), total);\n}`,
      output: '2 learners, 168 points',
      explain: 'HashMap owns its entries; values() borrows each score.',
    },
    [
      'Passing String where &str would avoid transferring ownership.',
      'Assuming HashMap iteration follows insertion order.',
    ],
    {
      prompt: 'Build a Vec of lesson titles, filter those longer than ten characters and print the count.',
      steps: ['Create the vector.', 'Use iter().filter().', 'Count and print.'],
    },
    [
      'Vec grows and may reallocate; reserve when you know the size.',
      '&str is a borrowed string view; String owns its buffer.',
      'HashMap lookup is fast but iteration order is unspecified.',
    ],
    [
      q('Why might a reference into a Vec be invalid after push?', 'The vector may reallocate and move its elements', ['push clears the vector', 'References become mutable', 'Vectors cannot be borrowed'], 'Reallocation invalidates addresses of existing items.'),
      q('Which type should a function accept for a read-only text parameter?', '&str', ['String', 'Vec<u8>', 'char'], 'It accepts both literals and owned strings.'),
    ],
  ),

  traits: t(
    'Traits describe behaviour that types can implement. They are Rust\'s tool for shared interfaces without inheritance, and they underpin generics, printing and iteration.',
    [
      'Define and implement a trait',
      'Use trait bounds on generic functions',
      'Recognise common standard traits',
    ],
    [
      ['Behaviour without inheritance', 'A trait is a set of method signatures. A type implements the trait by providing those methods, and generic functions can then accept any type with the required behaviour. Unlike inheritance, a trait does not copy data or state: it only promises capabilities. That keeps types small and makes it possible to implement the same trait for many unrelated types, including types from another crate as long as the trait or the type is local to your crate.'],
      ['Bounds and dispatch', 'Writing fn describe<T: Display>(item: &T) constrains T to types that can be displayed. The compiler generates code for each concrete type, so calls are resolved statically with no virtual dispatch at runtime. When you need several different types behind one interface at runtime, a trait object such as &dyn Display provides dynamic dispatch instead. Most application code uses generic bounds; trait objects appear at plugin boundaries and heterogeneous collections.'],
    ],
    {
      lang: 'rust',
      code: `trait Summary { fn headline(&self) -> String; }\n\nstruct Lesson { title: String }\nimpl Summary for Lesson {\n    fn headline(&self) -> String { self.title.clone() }\n}\n\nfn show<T: Summary>(item: &T) { println!("{}", item.headline()); }\n\nfn main() { show(&Lesson { title: "Ownership".into() }); }`,
      output: 'Ownership',
      explain: 'The generic function works for any type implementing Summary.',
    },
    [
      'Designing traits with many unrelated methods instead of small capabilities.',
      'Reaching for trait objects when a generic bound would be simpler.',
    ],
    {
      prompt: 'Define a trait Fee with a method amount(), implement it for two structs and print both.',
      steps: ['Declare the trait.', 'Implement for two types.', 'Write a generic print function.'],
    },
    [
      'Traits describe capabilities, not stored state.',
      'Generic bounds are checked at compile time.',
      'Standard traits such as Display and Clone are implemented the same way as your own.',
    ],
    [
      q('What does T: Display mean in a function signature?', 'T must implement the Display trait', ['T is a displayable macro', 'T must be a string', 'T can be converted to JSON'], 'Bounds restrict which types may be used.'),
      q('Which approach uses dynamic dispatch?', 'A trait object such as &dyn Trait', ['A generic function with T: Trait', 'A derive macro', 'A tuple struct'], 'Trait objects resolve method calls at runtime.'),
    ],
  ),

  generics: t(
    'Generics let one definition work for many types while preserving type safety. They are the reason Rust can express reusable abstractions without losing the compiler\'s guarantees.',
    [
      'Write generic functions and structs',
      'Use multiple type parameters and bounds',
      'Understand where monomorphization matters',
    ],
    [
      ['One definition, many types', 'A generic function names a type parameter in angle brackets and uses it in parameters or the return type. The compiler checks the body once with the stated bounds, then generates a concrete version for each type actually used. That process, called monomorphization, keeps calls fast because there is no runtime lookup, at the cost of some extra compiled code. Generic structs such as Option<T> and Result<T, E> work the same way.'],
      ['Keeping bounds honest', 'Only require the bounds the body truly needs. A function that merely compares two values needs PartialOrd, not Ord plus Clone. Tighter bounds make a function usable in more places and communicate the real contract. Where bounds become long, extract a trait that names the combined capability. Compiler error messages for generic code can be verbose, but they usually point to the exact missing bound, so read the last line first.'],
    ],
    {
      lang: 'rust',
      code: `fn largest<T: PartialOrd + Copy>(items: &[T]) -> T {\n    let mut best = items[0];\n    for &item in items { if item > best { best = item; } }\n    best\n}\n\nfn main() { println!("{}", largest(&[4, 9, 2])); }`,
      output: '9',
      explain: 'PartialOrd permits comparison and Copy allows the value to be duplicated.',
    },
    [
      'Adding bounds by trial and error without understanding the body.',
      'Returning references to local values from a generic function.',
    ],
    {
      prompt: 'Write a generic function first(&[T]) -> Option<&T> and use it with integers and strings.',
      steps: ['No bounds are needed.', 'Return items.first().', 'Print both results with Debug.'],
    },
    [
      'Generics are compiled into concrete versions per type.',
      'Bounds state only what the body requires.',
      'Standard library types like Option and Vec are generic.',
    ],
    [
      q('What is monomorphization?', 'Generating a concrete function per used type', ['Converting generics to strings', 'Running code in an interpreter', 'Removing all type checks'], 'It keeps generic calls statically dispatched.'),
      q('Which bound allows values to be compared with >?', 'PartialOrd', ['Copy', 'Debug', 'Clone'], 'PartialOrd provides partial ordering comparisons.'),
    ],
  ),

  modules: t(
    'Modules and crates let a Rust project grow without becoming one unreadable file. The module tree controls visibility, and Cargo manages dependency versions and reproducible builds.',
    [
      'Split code into modules and control visibility with pub',
      'Bring items into scope with use',
      'Read Cargo.toml and lock dependencies',
    ],
    [
      ['A tree of modules', 'Every crate starts with a root module, usually src/main.rs or src/lib.rs. Declaring mod courses; tells Rust to look for src/courses.rs or src/courses/mod.rs. Items are private to their parent module unless marked pub, so the public surface of a module is a deliberate choice. use shortens paths inside a module but does not change visibility. A common pattern is to make implementation modules private and re-export a small set of items from the crate root.'],
      ['Cargo and the lockfile', 'Cargo.toml declares the package metadata and dependencies; Cargo.lock pins exact versions for an application. Commit the lockfile for binaries so every build uses the same dependency graph, and let libraries be more flexible. Cargo commands are consistent: cargo test runs the test harness, cargo clippy lints common mistakes, cargo fmt formats code and cargo build --release produces an optimised binary. Learning these five commands covers most of the day-to-day workflow.'],
    ],
    {
      lang: 'bash',
      code: `src/\n  main.rs      # mod courses;\n  courses.rs   # pub struct Course { ... }\n\ncargo fmt\ncargo clippy\ncargo test`,
      output: 'Finished test target(s) ... ok',
      explain: 'The module tree is files and directories; Cargo formats, lints and tests them.',
    },
    [
      'Marking everything pub to avoid thinking about module boundaries.',
      'Deleting Cargo.lock from an application repository.',
    ],
    {
      prompt: 'Split a small program into a main module and a utils module, then call a public function from utils.',
      steps: ['Create src/utils.rs.', 'Declare mod utils in main.', 'Call utils::helper().'],
    },
    [
      'Items are private until marked pub.',
      'use shortens paths; it does not grant access.',
      'Cargo.lock makes application builds reproducible.',
    ],
    [
      q('What makes an item visible outside its module?', 'The pub keyword', ['The use keyword', 'A larger file name', 'A comment'], 'use imports; pub changes visibility.'),
      q('Why commit Cargo.lock for an application?', 'To pin the exact dependency versions in every build', ['To store compiled binaries', 'To hide secrets', 'To replace Cargo.toml'], 'Reproducible builds avoid surprise upgrades.'),
    ],
  ),

  concurrency: t(
    'Rust makes thread safety a type-system property. Send and Sync express whether a value can move between threads or be shared, so many data races are rejected before the program runs.',
    [
      'Spawn threads and join their results',
      'Explain Send and Sync in practical terms',
      'Share state safely with Arc and Mutex',
    ],
    [
      ['Threads without shared chaos', 'std::thread::spawn starts a thread that runs a closure. Joining the handle waits for it to finish and returns its result. The compiler checks captured values: to move a value into another thread it must implement Send, meaning ownership can be transferred safely. Most Rust types are Send; raw pointers and certain reference-counting types are not.'],
      ['Shared ownership, controlled mutation', 'Arc<T> is an atomically reference-counted pointer that allows several threads to own the same value. Mutex<T> allows exactly one thread to mutate the guarded data at a time, and lock() returns a guard that releases the lock when it drops. The combination is common: Arc<Mutex<State>> gives shared access with serialised writes. Forgetting to handle a poisoned mutex or holding a lock across slow work are the usual mistakes, so keep the critical section short.'],
    ],
    {
      lang: 'rust',
      code: `use std::sync::{Arc, Mutex};\nuse std::thread;\n\nfn main() {\n    let count = Arc::new(Mutex::new(0));\n    let mut handles = vec![];\n    for _ in 0..4 {\n        let c = Arc::clone(&count);\n        handles.push(thread::spawn(move || { *c.lock().unwrap() += 1; }));\n    }\n    for h in handles { h.join().unwrap(); }\n    println!("{}", *count.lock().unwrap());\n}`,
      output: '4',
      explain: 'Arc shares ownership; Mutex serialises the increment.',
    },
    [
      'Sharing a plain Rc across threads, which the compiler correctly rejects.',
      'Holding a mutex guard while performing a slow network call.',
    ],
    {
      prompt: 'Spawn four threads that each push their number into a shared Vec inside Arc<Mutex<_>>, then print the sorted result.',
      steps: ['Clone the Arc per thread.', 'Lock before push.', 'Join all handles and sort.'],
    },
    [
      'Send permits transfer between threads; Sync permits sharing by reference.',
      'Arc provides shared ownership; Mutex provides exclusive access.',
      'Join handles propagate panics from child threads.',
    ],
    [
      q('Which trait allows ownership to move to another thread?', 'Send', ['Sync', 'Copy', 'Display'], 'Sync concerns shared references; Send concerns moving values.'),
      q('Why wrap shared mutable state in a Mutex?', 'To allow exactly one thread to mutate it at a time', ['To clone it automatically', 'To make it immutable', 'To speed up all reads'], 'The lock guard releases automatically when dropped.'),
    ],
  ),

  async: t(
    'Async Rust handles many concurrent I/O operations on few threads. Futures are lazy, and an executor polls them when they are ready to make progress.',
    [
      'Explain how async functions and futures work',
      'Use an async runtime such as Tokio',
      'Avoid blocking calls inside async tasks',
    ],
    [
      ['Futures are lazy', 'Calling an async function does not run its body immediately; it returns a Future that must be awaited or spawned on an executor. Awaiting yields control back to the executor when the operation would block, allowing another task to run. This is why an async server can handle thousands of connections on a handful of threads. Tokio is the most common runtime and provides timers, networking and task spawning.'],
      ['Do not block the executor', 'A synchronous disk read or CPU-heavy loop inside an async task blocks the worker thread, so every other task on that thread stalls. Use the asynchronous equivalent provided by the runtime, or move CPU-bound work to a blocking thread pool with spawn_blocking. Cancellation is another design consideration: dropping a future stops it, so cleanup code must be written to handle that. Async is a tool for concurrent I/O, not a universal upgrade for every function.'],
    ],
    {
      lang: 'rust',
      code: `use tokio::time::{sleep, Duration};\n\nasync fn lesson(id: u32) -> u32 {\n    sleep(Duration::from_millis(10)).await;\n    id * 2\n}\n\n#[tokio::main]\nasync fn main() {\n    let (a, b) = tokio::join!(lesson(2), lesson(3));\n    println!("{} {}", a, b);\n}`,
      output: '4 6',
      explain: 'join! polls both futures concurrently on the same runtime.',
    },
    [
      'Calling std::thread::sleep inside an async task.',
      'Assuming an async function runs as soon as it is called.',
    ],
    {
      prompt: 'Write two async functions that simulate a delay and return a string, then run them concurrently with join!.',
      steps: ['Use tokio::time::sleep.', 'Mark main with #[tokio::main].', 'Print both results.'],
    },
    [
      'Futures do nothing until polled.',
      'A runtime such as Tokio executes them.',
      'Blocking work must stay off async worker threads.',
    ],
    [
      q('What happens when an async function is called?', 'It returns a lazy Future', ['It runs immediately on a new thread', 'It blocks the caller', 'It panics unless awaited'], 'The body runs when the future is polled.'),
      q('Why avoid std::thread::sleep in an async task?', 'It blocks the executor thread and stalls other tasks', ['It is faster than async sleep', 'It cannot be compiled', 'It always panics'], 'Use the runtime\'s non-blocking timer instead.'),
    ],
  ),

  testing: t(
    'Rust treats tests as part of the language and the build workflow. Unit tests live beside the code they exercise, and integration tests check the public API from outside the crate.',
    [
      'Write unit and integration tests',
      'Use assertions and test helpers',
      'Run coverage-minded commands with Cargo',
    ],
    [
      ['Tests next to code', 'A module annotated with #[cfg(test)] is compiled only during testing, so helpers and fixtures do not ship in the release binary. Unit tests can reach private items, which makes it practical to test small functions directly. Integration tests live in the tests directory and can only use the public API, which is exactly the perspective a consumer has. cargo test runs both, plus any examples that declare tests and documentation examples.'],
      ['Testing behaviour, not implementation', 'Assert on observable results: the returned value, the written file, the error variant. A test that checks which internal helper was called will fail after a harmless refactor. Name tests after the behaviour they protect, such as negative_price_is_rejected, and keep each case small. Table-driven tests iterate over a list of inputs and expected outputs, which makes edge cases easy to add and easy to read.'],
    ],
    {
      lang: 'rust',
      code: `fn add(a: i32, b: i32) -> i32 { a + b }\n\n#[cfg(test)]\nmod tests {\n    use super::add;\n    #[test]\n    fn adds_negative_numbers() {\n        assert_eq!(add(-2, 3), 1);\n    }\n}`,
      output: 'test tests::adds_negative_numbers ... ok',
      explain: 'The test module is compiled only for cargo test.',
    },
    [
      'Testing private implementation details instead of behaviour.',
      'Leaving the #[cfg(test)] attribute off so test code reaches production.',
    ],
    {
      prompt: 'Write three table-driven cases for a function that grades a score, then run cargo test.',
      steps: ['Create an array of (score, expected) pairs.', 'Loop and assert_eq!.', 'Run cargo test and read the summary.'],
    },
    [
      '#[cfg(test)] keeps test-only code out of releases.',
      'Integration tests exercise the public API.',
      'Test names should describe behaviour.',
    ],
    [
      q('Where do integration tests live in a Cargo project?', 'In the tests directory', ['Inside src/main.rs', 'In Cargo.toml', 'In the target folder'], 'They can only access the public API.'),
      q('What does #[cfg(test)] do?', 'Compiles an item only for test builds', ['Marks a test as ignored', 'Runs the test automatically', 'Makes an item public'], 'Test helpers stay out of the release binary.'),
    ],
  ),

  capstone: t(
    'The capstone is a command-line tool that reads a file of lesson titles, filters them, prints a summary and reports errors cleanly. It pulls together ownership, enums, Result, collections, traits and testing.',
    [
      'Design a small program with a clear public interface',
      'Combine Result, collections and pattern matching',
      'Test the behaviour and handle user errors politely',
    ],
    [
      ['Design before code', 'Write down what the tool accepts and what it prints before opening the editor. A CLI that takes a path and prints columns for title, lesson count and status has a small contract, which makes it easy to test. Split the program into a library crate holding the logic and a binary crate that parses arguments and prints results. That separation lets tests call the logic without spawning a process.'],
      ['Finish with real checks', 'Handle a missing file with a friendly message rather than a panic, parse each line into a struct, skip blank lines and sort by lesson count. Add unit tests for the parser and an integration test that runs the binary on a temporary file. Run cargo fmt, cargo clippy and cargo test before calling it done. The goal is not a clever program; it is a small one you can hand to someone else with confidence.'],
    ],
    {
      lang: 'rust',
      code: `use std::fs;\n\nfn titles(path: &str) -> Result<Vec<String>, String> {\n    let text = fs::read_to_string(path).map_err(|e| e.to_string())?;\n    Ok(text.lines().filter(|l| !l.trim().is_empty()).map(str::to_string).collect())\n}\n\nfn main() {\n    match titles("courses.txt") {\n        Ok(list) => println!("{} courses loaded", list.len()),\n        Err(e) => eprintln!("could not load courses: {}", e),\n    }\n}`,
      output: 'could not load courses: No such file or directory',
      explain: 'Errors become messages; success prints a count. No panic reaches the user.',
    },
    [
      'Panicking on user input mistakes instead of returning an error.',
      'Putting all logic in main so it cannot be tested directly.',
    ],
    {
      prompt: 'Extend the tool to sort titles alphabetically and print the first three, with a test that checks the order.',
      steps: ['Sort the vector in the library function.', 'Take the first three in main.', 'Add a unit test with five titles.'],
    },
    [
      'Define the CLI contract before writing code.',
      'Keep logic in a library crate so tests can call it.',
      'Format, lint and test before shipping.',
    ],
    [
      q('Why keep logic in a library crate for a CLI?', 'Tests can call it without spawning a process', ['Binaries cannot contain functions', 'It makes the executable smaller', 'Libraries cannot return errors'], 'The binary becomes a thin presentation layer.'),
      q('Which is the right response to a missing input file?', 'Return or print a helpful error', ['Call unwrap and panic', 'Silently treat it as empty data', 'Delete the file'], 'User mistakes deserve clear messages, not crashes.'),
    ],
  ),
};

module.exports = {
  slug: 'rust-programming',
  title: 'Rust Programming',
  shortDescription:
    'Learn Rust from ownership to async: write safe, fast programs with real projects and quizzes.',
  description:
    'A practical Rust course for developers who want memory safety without a garbage collector. You will learn variables and types, ownership and borrowing, structs, enums and pattern matching, error handling, collections, traits and generics, modules and Cargo, concurrency, async Rust, testing and a command-line capstone. Every lesson includes a worked example, common mistakes, practice tasks and questions in the module quiz.',
  level: 'Intermediate',
  price: 99.99,
  duration: '8 weeks',
  featured: false,
  outcomes: [
    'Explain ownership, borrowing and lifetimes in practical terms',
    'Model data with structs, enums and pattern matching',
    'Handle errors with Result and the question-mark operator',
    'Use collections, traits and generics in reusable code',
    'Organise projects with modules and Cargo',
    'Write thread-safe and async programs',
    'Test Rust code at unit and integration level',
    'Build and ship a command-line tool',
  ],
  requirements: [
    'Experience with at least one other programming language',
    'A Rust toolchain installed with rustup',
    'Comfort using a terminal',
  ],
  targetAudience:
    'Backend, systems and JavaScript developers who want Rust for performance-critical or safety-critical work.',
  modules: [
    {
      title: 'Module 1: Language foundations',
      description: 'Set up the toolchain and learn the syntax and expressions Rust is built from.',
      check: [
        q('Why are Rust variables immutable by default?',
          'Immutability makes intent visible and prevents accidental changes',
          ['Rust cannot reassign any variable', 'It makes programs faster at runtime', 'The compiler forbids mut entirely'],
          'Add mut only when a value must change.'),
        q('What does an if expression produce in Rust?',
          'The value of the branch that runs',
          ['Always a boolean', 'A tuple of both branches', 'Nothing; it is a statement'],
          'All branches must agree on type.'),
      ],
      lessons: [
        { title: 'Why Rust', objective: 'Understand the safety and performance trade-off.', topic: 'why-rust', minutes: 25 },
        { title: 'Variables and types', objective: 'Use bindings, mutability and basic types.', topic: 'variables-and-types', minutes: 25 },
        { title: 'Control flow', objective: 'Write if expressions and loops that return values.', topic: 'control-flow', minutes: 25 },
        { title: 'Functions', objective: 'Write clear signatures and expression bodies.', topic: 'functions', minutes: 25 },
      ],
    },
    {
      title: 'Module 2: Ownership and data',
      description: 'Master the ideas that make Rust different: moves, borrows, slices and algebraic types.',
      check: [
        q('A function needs to read a String but not keep it. What should it accept?',
          'A &String or &str reference',
          ['An owned String by value', 'A clone of the string', 'A raw pointer'],
          'Borrowing avoids transferring ownership.'),
        q('Why does an enum with data model states better than separate optional fields?',
          'Invalid combinations of fields cannot be constructed',
          ['Enums use less memory always', 'Enums are easier to serialize', 'Enums avoid pattern matching'],
          'Each variant carries exactly the data that state needs.'),
      ],
      lessons: [
        { title: 'Ownership and moves', objective: 'Predict moves and choose borrowing.', topic: 'ownership', minutes: 35 },
        { title: 'Slices', objective: 'Borrow ranges of arrays and vectors.', topic: 'slices', minutes: 25 },
        { title: 'Structs', objective: 'Model domain data and add methods.', topic: 'structs', minutes: 30 },
        { title: 'Enums and matching', objective: 'Model states and handle every variant.', topic: 'enums', minutes: 30 },
        { title: 'Pattern matching', objective: 'Destructure values with exhaustive matches.', topic: 'pattern-matching', minutes: 25 },
      ],
    },
    {
      title: 'Module 3: Building real programs',
      description: 'Handle failure explicitly, store data and write reusable abstractions.',
      check: [
        q('Inside a function returning Result, what does ? do?',
          'Returns the error early or unwraps success',
          ['Prints the error and continues', 'Converts the error into a panic', 'Retries the operation once'],
          'It is concise error propagation.'),
        q('Which bound lets two generic values be compared with >?',
          'PartialOrd',
          ['Debug', 'Clone', 'Copy'],
          'PartialOrd provides comparison operators.'),
      ],
      lessons: [
        { title: 'Error handling', objective: 'Return Result and propagate with ?.', topic: 'error-handling', minutes: 30 },
        { title: 'Collections', objective: 'Use vectors, strings and hash maps effectively.', topic: 'collections', minutes: 30 },
        { title: 'Traits', objective: 'Define shared behaviour without inheritance.', topic: 'traits', minutes: 30 },
        { title: 'Generics', objective: 'Write reusable, type-safe functions.', topic: 'generics', minutes: 30 },
        { title: 'Modules and Cargo', objective: 'Organise a crate and manage dependencies.', topic: 'modules', minutes: 25 },
      ],
    },
    {
      title: 'Module 4: Production Rust',
      description: 'Run work in parallel, handle I/O asynchronously, test thoroughly and ship a tool.',
      check: [
        q('Why is Arc<Mutex<T>> a common pattern?',
          'Arc gives shared ownership and Mutex serialises writes',
          ['Arc makes data immutable and Mutex clones it', 'Arc starts threads and Mutex joins them', 'Arc replaces all error handling'],
          'Together they allow safe shared mutation across threads.'),
        q('Which command should run before you call a Rust project finished?',
          'cargo fmt, cargo clippy and cargo test',
          ['cargo clean only', 'rustc main.rs', 'Delete Cargo.lock'],
          'Formatting, linting and tests catch common mistakes.'),
      ],
      lessons: [
        { title: 'Concurrency', objective: 'Spawn threads and share state safely.', topic: 'concurrency', minutes: 35 },
        { title: 'Async Rust', objective: 'Use futures and an async runtime correctly.', topic: 'async', minutes: 35 },
        { title: 'Testing', objective: 'Write unit and integration tests.', topic: 'testing', minutes: 30 },
        { title: 'Capstone CLI', objective: 'Build, test and document a small tool.', topic: 'capstone', minutes: 45 },
      ],
    },
  ],
  topics,
};
