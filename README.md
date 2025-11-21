# Quiz Builder

A React-based quiz application that allows you to upload Excel/CSV files with questions and generate interactive quizzes.

## Features

- Upload Excel (.xlsx, .xls) or CSV files
- Questions in column A, answers in column B, optional HTML details in column C
- Two test modes: Single question or All questions at once
- Difficulty modes: Default (3 choices) or Hard (all choices)
- "See More Detail" button for correct answers with HTML content
- Score tracking

## How to Run

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Start the development server:**

   ```bash
   npm run dev
   ```

3. **Open your browser:**
   The app will be available at `http://localhost:5173` (or the port shown in the terminal)

## Building for Production

To create a production build:

```bash
npm run build
```

The built files will be in the `dist/` folder.

## File Format

Your Excel/CSV file should have:

- **Column A**: Questions
- **Column B**: Correct answers
- **Column C**: Optional HTML content for "See More Detail" (can be empty)

Example:

```
What is 2+2? | 4 | <p>The answer is 4 because...</p>
What is the capital of France? | Paris | <p>Paris is the capital...</p>
```

## Requirements

- Node.js 16+ and npm
