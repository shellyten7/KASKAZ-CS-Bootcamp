# Setup & Watch Guide (Zero Command Line!)

Welcome to **KASKAZ CS Bootcamp**! Everything below uses normal clicks, menus, and installers—no terminal or command-line tools needed.

---

## Part 1: Set Up Your Accounts & Laptop (About 15 Minutes)

### 1. Google Account + Google AI Plan
1. Make sure you have **Google Chrome** installed (`google.com/chrome`) and sign in to Chrome with your **Google account**.
2. Upgrade your Google account to **Google AI Plus** (great to start with) or **Google AI Pro** (handy once sessions get longer) via **Google One / Gemini** (`gemini.google.com` → click **Upgrade**).
   - Signing in with this same Google account unlocks both **Google Antigravity** and the **YouTube Ask (✨)** button below videos.

### 2. Create Your `Programming` Folder
1. Open **File Explorer** (click the yellow folder icon on your taskbar, or press `Windows + E`).
2. First, turn on file extensions so Windows never hides `.html` or `.xml`:
   - In the top bar of File Explorer, click **View → Show → File name extensions** (make sure it has a checkmark).
3. Go to your personal user folder: click **This PC** → **Local Disk (C:)** → **Users** → open the folder with **your name**.
4. **Right-click** an empty space inside your user folder → hover over **New** → click **Folder**.
5. Type **`Programming`** and press **Enter**.
6. *(Optional tip)* Right-click your new `Programming` folder and click **Pin to Quick access** so you can jump straight to it anytime.

### 3. GitHub Account + GitHub Desktop (Save & Sync Your Work Visually)
1. Go to `github.com`, click **Sign up**, and create a free account.
2. Download and install **GitHub Desktop** from `desktop.github.com` (double-click the downloaded installer just like any normal app).
3. Open **GitHub Desktop** and click **Sign in to GitHub.com** to connect your account.
4. Get your own copy of the bootcamp folder:
   - Open the bootcamp repository link your instructor shares with you on GitHub.com and click the **Fork** button in the top-right corner → click **Create fork**. (This makes your own personal copy on GitHub *and* stays linked so you can pull future lessons with 1 click!)
   - Switch to **GitHub Desktop**, click **File → Clone Repository...**, select your forked `KASKAZ-CS-Bootcamp` repo, click **Choose...** next to **Local Path**, select your **`Programming`** folder, and click **Clone**.
   - Anytime you finish a lesson later, open GitHub Desktop and click **Commit** then **Push** to back up your progress. Whenever your instructor adds new lessons (Phases 4–8), just click **Sync fork → Update branch** on your GitHub fork page, then click **Fetch origin → Pull origin** in GitHub Desktop.

### 4. Install Google Antigravity & Open Your Bootcamp Folder
1. Go to `antigravity.google`, download the installer for Windows (or macOS), and double-click to install it.
2. Launch **Antigravity**, pick Light or Dark theme, and click **Continue with Google** using the same Google account from Step 1.
3. Click **File → Open Folder...**, navigate to `Programming → KASKAZ-CS-Bootcamp`, and click **Select Folder**.
4. **How to open your `.html` and `.xml` files in Chrome:**
   - Open your `Programming → KASKAZ-CS-Bootcamp → curriculum` folder in File Explorer, **right-click** the file (for example `card.html`), choose **Open with → Google Chrome**, and click **Always**—after that, double-clicking any `.html` file opens it straight in Chrome! (You can also drag a file icon from File Explorer straight into an open Chrome window.)
   - Keep **Antigravity** on one half of your screen and **Chrome** on the other half so you can save (`Ctrl + S`) and refresh Chrome (`Ctrl + R` or `F5`) in one second.
5. Open the chat panel in Antigravity and say **"Let's start!"** whenever you're ready for Lesson 1.

*(Note: Your instructor will make sure the hidden lab checker runtime is installed once behind the scenes—you don't need to touch a terminal at all during Lessons 1–3.)*

---

## Part 2: Watch Each Video Interactively With the YouTube Gemini Star (✨)

Before each hands-on lab, watch its short video(s) actively instead of passively:

1. Open the YouTube link while signed into your Google account.
2. Look right **below the video player** (next to Share / Save) and click the **Ask** button with the **Gemini sparkle/star icon (✨)**.
3. **Copy and paste** the matching prompt below into the Ask box so Gemini turns the video into an interactive 1-question-at-a-time mini-quiz.
4. *(Fallback)* If a video doesn't show the **Ask (✨)** button on your account yet, copy the YouTube URL, open `gemini.google.com`, paste the link along with the exact same prompt, and Gemini will quiz you on the video there.

---

### Lesson 1 Video — Early Computing (Crash Course CS #1)
- **Watch:** https://www.youtube.com/watch?v=O5nskjZ_GoI
- **Paste into YouTube Ask (✨):**

> Quiz me interactively on this video to make sure I caught the key ideas before I start my first hands-on lab. Ask me 4 short questions, ONE question at a time, and wait for my answer before asking the next one. Focus on: (1) why people moved from manual human tables to mechanical computing machines, (2) how Jacquard's loom and Herman Hollerith's punch cards encoded instructions or data onto a physical medium, and (3) why a machine needs clear, unambiguous structure instead of guessing like a human. If I miss something, give me a gentle hint with the clickable video timestamp so I can rewatch that moment. Keep it conceptual—do not mention CSS, JavaScript, or coding syntax.

---

### Lesson 2 Videos — Watch Episodes 2, 3, and 4 in Order

#### Video 2.1 — Electronic Computing (Crash Course CS #2)
- **Watch:** https://www.youtube.com/watch?v=LN0ucKNX0hc
- **Paste into YouTube Ask (✨):**

> Quiz me interactively on this video—4 short questions, ONE question at a time, waiting for my answer before moving on. Focus on: (1) what a relay is and why moving mechanical parts caused bottlenecks (and the origin of "debugging"), (2) how vacuum tubes and then transistors improved on relays, and (3) the big takeaway that all of these are just faster ways to flip an electrical switch ON or OFF. Give me hints with clickable video timestamps if I get stuck, and finish with a 2-sentence recap. Keep it focused purely on the hardware ideas in this video—no programming syntax yet.

#### Video 2.2 — Boolean Logic & Logic Gates (Crash Course CS #3)
- **Watch:** https://www.youtube.com/watch?v=gI-qXk7XojA
- **Paste into YouTube Ask (✨):**

> Quiz me interactively on this video—5 short questions, ONE question at a time, waiting for my answer each time. Focus on: (1) why computers use two states (TRUE/FALSE or 1/0) instead of 10 digits, (2) how NOT, AND, OR, and XOR gates work—give me at least two quick "if input A is ___ and input B is ___, what comes out?" scenarios to predict, and (3) how simple gates combine to make bigger decisions. If I miss one, give me a hint with the clickable video timestamp instead of just giving away the answer. Keep it strictly to Boolean logic and gates—do not introduce JavaScript or programming syntax yet.

#### Video 2.3 (Main Anchor for Lesson 2) — Representing Numbers and Letters with Binary (Crash Course CS #4)
- **Watch:** https://www.youtube.com/watch?v=1GSjbWt0c9M
- **Paste into YouTube Ask (✨):**

> Quiz me interactively on this video—5 short questions, ONE question at a time, waiting for my answer before moving on. This video is the main foundation for my next lab, so make sure I really nail: (1) what a bit and a byte are, (2) how binary (base-2) represents numbers using powers of 2 (give me one tiny binary number to convert), (3) how ASCII represents letters and symbols as numbers, (4) why ASCII ran out of room for accented letters, other languages, and emojis, and (5) how Unicode solves that problem as a shared standard. Use clickable video timestamps if I need a hint, and keep it conceptual—no CSS or JavaScript.

---

### Lesson 3 Video — Theory: Markup Languages
- **Watch:** https://www.youtube.com/watch?v=6PWOswN4lgg
- **Paste into YouTube Ask (✨):**

> Quiz me interactively on this video—4 short questions, ONE question at a time, waiting for my answer before continuing. Focus on: (1) what a markup language is in plain English, (2) the difference in purpose between HTML, XML, and LaTeX, (3) why different markup languages exist even though they all annotate plain text, and (4) ask me to give one real-world example of when you would pick HTML vs. XML. If I miss anything, give me a short hint with a clickable timestamp. Do not teach coding syntax, CSS, or JavaScript—keep it focused on markup language concepts.
