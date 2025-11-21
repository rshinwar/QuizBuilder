# 🚀 Quick Start Guide - Quiz Builder

## Step-by-Step Instructions

### Step 1: Open Terminal/PowerShell
- Press `Windows Key + R`
- Type `powershell` or `cmd` and press Enter
- Or search for "PowerShell" in the Start menu

### Step 2: Navigate to Project Folder
Copy and paste this command:
```powershell
cd "C:\Users\rshin\Downloads\Quiz builder"
```

### Step 3: Install Dependencies (First Time Only)
```powershell
npm install
```
Wait for it to finish (takes about 30-60 seconds)

### Step 4: Start the App
```powershell
npm run dev
```

### Step 5: Open in Browser
You'll see a message like:
```
➜  Local:   http://localhost:5173/
```
Open your browser and go to: **http://localhost:5173**

---

## 🛑 To Stop the Server
Press `Ctrl + C` in the terminal

## 🔄 To Run Again Later
Just run:
```powershell
cd "C:\Users\rshin\Downloads\Quiz builder"
npm run dev
```
(You don't need to run `npm install` again unless you delete the `node_modules` folder)

---

## 📝 Troubleshooting

**Problem:** "npm is not recognized"
- **Solution:** Install Node.js from https://nodejs.org/

**Problem:** Port 5173 is already in use
- **Solution:** The terminal will show a different port number (like 5174). Use that instead.

**Problem:** "Cannot find module"
- **Solution:** Run `npm install` again

---

## 📁 File Format for Upload

Your CSV/Excel file should have:
- **Column A**: Questions
- **Column B**: Correct answers  
- **Column C**: HTML details (optional, for "See More Detail" button)

Example:
```
What is 2+2? | 4 | <p>Explanation here...</p>
What color is the sky? | Blue | <p>More info...</p>
```

