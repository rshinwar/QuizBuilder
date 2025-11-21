import { useState, useRef, useEffect } from "react";
import { Trash2, Upload } from "lucide-react";
import * as XLSX from "xlsx";

export default function QuizApp() {
  const [questions, setQuestions] = useState([]);
  const [testMode, setTestMode] = useState(false);
  const [viewingHtml, setViewingHtml] = useState(false);
  const [htmlContent, setHtmlContent] = useState("");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [testQuestions, setTestQuestions] = useState([]);
  const [allWrongAnswers, setAllWrongAnswers] = useState(false);
  const [displayMode, setDisplayMode] = useState(null); // null, 'single', or 'all'
  const [questionAnswers, setQuestionAnswers] = useState({}); // Store answers per question
  const questionRefsMap = useRef({}); // Store refs for each question
  const questionRef = useRef(null);
  const nextButtonRef = useRef(null);
  const testContainerRef = useRef(null);

  useEffect(() => {
    if (answered && nextButtonRef.current) {
      setTimeout(() => {
        nextButtonRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    }
  }, [answered]);

  useEffect(() => {
    // When exiting HTML viewer in all questions mode, scroll to the current question
    if (!viewingHtml && displayMode === "all" && testMode) {
      setTimeout(() => {
        if (questionRefsMap.current[currentQuestionIndex]) {
          questionRefsMap.current[currentQuestionIndex].scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
      }, 100);
    }
  }, [viewingHtml, displayMode, currentQuestionIndex, testMode]);

  useEffect(() => {
    // When test questions change (difficulty toggle), scroll to current question in all mode
    if (displayMode === "all" && testMode && testQuestions.length > 0) {
      setTimeout(() => {
        if (questionRefsMap.current[currentQuestionIndex]) {
          questionRefsMap.current[currentQuestionIndex].scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
      }, 800);
    }
  }, [testQuestions, displayMode, testMode]);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const workbook = XLSX.read(event.target.result, { type: "binary" });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];

        // Get the range of data to ensure we read all columns
        const range = XLSX.utils.decode_range(sheet["!ref"]);
        const data = [];

        for (let row = range.s.r; row <= range.e.r; row++) {
          const rowData = [];
          for (let col = range.s.c; col <= range.e.c; col++) {
            const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
            const cell = sheet[cellAddress];
            rowData.push(cell ? cell.v : "");
          }
          data.push(rowData);
        }

        const loadedQuestions = data
          .map((row, idx) => {
            if (row[0] && row[1]) {
              const htmlContent = row[2] ? row[2].toString().trim() : "";
              return {
                id: Date.now() + idx,
                question: row[0].toString().trim(),
                correct: row[1].toString().trim(),
                html: htmlContent,
              };
            }
            return null;
          })
          .filter((q) => q !== null);

        if (loadedQuestions.length < 4) {
          alert("Please provide at least 4 questions in your Excel file");
          return;
        }

        setQuestions(loadedQuestions);

        // Comprehensive debugging
        const questionsWithHtml = loadedQuestions.filter(
          (q) => q.html && q.html.length > 0
        );
        console.log(`========== EXCEL UPLOAD DEBUG ==========`);
        console.log(`Total questions loaded: ${loadedQuestions.length}`);
        console.log(`Questions with HTML content: ${questionsWithHtml.length}`);
        console.log(`\nQestions WITHOUT HTML:`);
        loadedQuestions.forEach((q, idx) => {
          if (!q.html || q.html.length === 0) {
            console.log(
              `  Q${idx + 1}: "${q.question.substring(0, 40)}..." - NO HTML`
            );
          }
        });
        console.log(`\nQuestions WITH HTML (first 100 chars):`);
        questionsWithHtml.forEach((q, idx) => {
          const originalIdx = loadedQuestions.indexOf(q);
          console.log(
            `  Q${originalIdx + 1}: "${q.html.substring(0, 100)}..."`
          );
        });
        console.log(`=====================================`);
      } catch (error) {
        alert("Error reading Excel file: " + error.message);
        console.error(error);
      }
    };
    reader.readAsBinaryString(file);
  };

  const deleteQuestion = (id) => {
    setQuestions(questions.filter((q) => q.id !== id));
  };

  const generateTest = (mode) => {
    if (questions.length < 4) {
      alert("Please add at least 4 questions before generating a test");
      return;
    }
    const shuffledQuestions = questions.map((q, idx) => {
      // Get all other questions' correct answers
      const otherAnswers = questions
        .filter((_, i) => i !== idx)
        .map((other) => other.correct);

      // Select wrong answers based on mode
      let selectedWrongAnswers = otherAnswers;
      if (!allWrongAnswers) {
        // Default mode: select 3 random wrong answers
        const availableIndices = [...Array(otherAnswers.length).keys()];
        selectedWrongAnswers = [];
        for (let i = 0; i < Math.min(3, otherAnswers.length); i++) {
          const randomIdx = Math.floor(Math.random() * availableIndices.length);
          selectedWrongAnswers.push(otherAnswers[availableIndices[randomIdx]]);
          availableIndices.splice(randomIdx, 1);
        }
      }

      // Use all selected answers as wrong answers
      const allAnswers = [q.correct, ...selectedWrongAnswers];
      const shuffled = allAnswers.sort(() => Math.random() - 0.5);

      return {
        id: q.id,
        question: q.question,
        correct: q.correct,
        html: q.html, // Explicitly preserve HTML
        choices: shuffled,
      };
    });
    setTestQuestions(shuffledQuestions);
    setTestMode(true);
    setDisplayMode(mode);
    setCurrentQuestionIndex(0);
    setScore(0);
    setSelectedAnswer(null);
    setAnswered(false);
    setQuestionAnswers({}); // Reset answers for new test
    questionRefsMap.current = {}; // Reset refs for new test

    // Debug: check HTML preservation
    const testWithHtml = shuffledQuestions.filter(
      (q) => q.html && q.html.length > 0
    );
    console.log(`\n========== TEST GENERATION DEBUG ==========`);
    console.log(`Total questions in test: ${shuffledQuestions.length}`);
    console.log(`Questions with HTML: ${testWithHtml.length}`);
    console.log(`\nQuestions WITHOUT HTML in test:`);
    shuffledQuestions.forEach((q, idx) => {
      if (!q.html || q.html.length === 0) {
        console.log(`  Q${idx + 1}: "${q.question.substring(0, 40)}..."`);
      }
    });
    console.log(`==========================================`);

    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 100);
  };

  const handleAnswerSelect = (answer) => {
    if (answered) return; // Prevent selecting answer if already answered

    setSelectedAnswer(answer);
    setAnswered(true);
    if (answer === testQuestions[currentQuestionIndex].correct) {
      setScore(score + 1);
    }
  };

  const regenerateTestWithDifficulty = (newMode) => {
    setAllWrongAnswers(newMode);
    const shuffledQuestions = questions.map((q, idx) => {
      const otherAnswers = questions
        .filter((_, i) => i !== idx)
        .map((other) => other.correct);

      let selectedWrongAnswers = otherAnswers;
      if (!newMode) {
        const availableIndices = [...Array(otherAnswers.length).keys()];
        selectedWrongAnswers = [];
        for (let i = 0; i < Math.min(3, otherAnswers.length); i++) {
          const randomIdx = Math.floor(Math.random() * availableIndices.length);
          selectedWrongAnswers.push(otherAnswers[availableIndices[randomIdx]]);
          availableIndices.splice(randomIdx, 1);
        }
      }

      const allAnswers = [q.correct, ...selectedWrongAnswers];
      const shuffled = allAnswers.sort(() => Math.random() - 0.5);

      return {
        id: q.id,
        question: q.question,
        correct: q.correct,
        html: q.html, // Explicitly preserve HTML
        choices: shuffled,
      };
    });
    setTestQuestions(shuffledQuestions);

    // Debug: check HTML preservation after difficulty change
    const testWithHtml = shuffledQuestions.filter(
      (q) => q.html && q.html.length > 0
    );
    console.log(
      `Difficulty toggled. Questions with HTML: ${testWithHtml.length} / ${shuffledQuestions.length}`
    );

    // useEffect will handle scrolling when testQuestions changes
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < testQuestions.length - 1) {
      const nextIdx = currentQuestionIndex + 1;
      setCurrentQuestionIndex(nextIdx);
      setSelectedAnswer(null);
      setAnswered(false);
      setViewingHtml(false);

      if (displayMode === "all") {
        // Scroll to next question in all questions mode
        setTimeout(() => {
          if (questionRefsMap.current[nextIdx]) {
            questionRefsMap.current[nextIdx].scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
          }
        }, 100);
      } else {
        // Single question mode
        if (questionRef.current) {
          setTimeout(() => {
            questionRef.current.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
          }, 100);
        }
      }
    } else {
      setTestMode(false);
    }
  };

  if (viewingHtml) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
        <div className="w-full">
          <div className="mb-6" ref={nextButtonRef}>
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex justify-between items-center gap-4">
                <button
                  onClick={() => {
                    setViewingHtml(false);
                    setTimeout(() => {
                      nextButtonRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                      });
                    }, 100);
                  }}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
                >
                  ← Back to Quiz
                </button>
                <div className="text-lg font-semibold text-gray-700">
                  Score: {score}/{testQuestions.length}
                </div>
                <button
                  onClick={nextQuestion}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
                >
                  {currentQuestionIndex === testQuestions.length - 1
                    ? "Finish"
                    : "Next Question"}
                </button>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div dangerouslySetInnerHTML={{ __html: htmlContent }} />
          </div>
        </div>
      </div>
    );
  }

  if (testMode && displayMode === "all") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
        <div className="w-full max-w-6xl mx-auto">
          <div className="space-y-4">
            {testQuestions.map((q, idx) => {
              const isCurrentQuestion = idx === currentQuestionIndex;
              const storedAnswer = questionAnswers[idx];
              const isAnsweredQuestion = storedAnswer !== undefined;
              const isCorrectAnswer = storedAnswer === q.correct;
              const isAnswered = answered && isCurrentQuestion;
              const isCorrect =
                selectedAnswer === q.correct && isCurrentQuestion;

              return (
                <div
                  key={idx}
                  ref={(el) => {
                    if (el) {
                      questionRefsMap.current[idx] = el;
                    }
                  }}
                  onClick={() => {
                    setCurrentQuestionIndex(idx);
                    if (isAnsweredQuestion) {
                      // Load the stored answer for this question
                      setSelectedAnswer(storedAnswer);
                      setAnswered(true);
                    } else {
                      // This question hasn't been answered yet
                      setSelectedAnswer(null);
                      setAnswered(false);
                    }
                  }}
                  className={`bg-white rounded-lg shadow-lg p-6 border-2 transition cursor-pointer ${
                    isCurrentQuestion
                      ? "border-indigo-500 bg-indigo-50"
                      : "border-gray-200 hover:border-indigo-300"
                  }`}
                >
                  <div className="text-sm text-gray-500 mb-2">
                    Question {idx + 1}
                  </div>
                  <h3 className="text-lg font-bold text-gray-800 mb-4">
                    {q.question}
                  </h3>

                  <div className="grid grid-cols-2 gap-2 mb-4">
                    {q.choices.map((choice, choiceIdx) => {
                      const isCorrectChoice = choice === q.correct;
                      const isSelected =
                        choice === selectedAnswer && isCurrentQuestion;
                      const isStoredAnswer =
                        choice === storedAnswer && !isCurrentQuestion;
                      let bgColor = "bg-white hover:bg-gray-50 border-gray-300";
                      let textColor = "text-gray-800";

                      if (isAnswered || isAnsweredQuestion) {
                        if (isCorrectChoice) {
                          bgColor = "bg-green-100 border-2 border-green-600";
                          textColor = "text-green-900 font-semibold";
                        } else if (
                          (isSelected || isStoredAnswer) &&
                          !isCorrectAnswer &&
                          !isCorrect
                        ) {
                          bgColor = "bg-red-100 border-2 border-red-600";
                          textColor = "text-red-900 font-semibold";
                        } else {
                          bgColor = "bg-gray-50";
                        }
                      }

                      return (
                        <button
                          key={choiceIdx}
                          onClick={() => {
                            if (!isAnsweredQuestion && isCurrentQuestion) {
                              setSelectedAnswer(choice);
                              setAnswered(true);

                              // Store the answer
                              const newAnswers = { ...questionAnswers };
                              newAnswers[idx] = choice;
                              setQuestionAnswers(newAnswers);

                              if (choice === q.correct) {
                                setScore(score + 1);
                              }
                            }
                          }}
                          className={`p-2 text-left border-2 rounded text-sm transition ${bgColor} ${textColor} ${
                            (isAnswered || isAnsweredQuestion) &&
                            !isCorrectChoice &&
                            !isSelected &&
                            !isStoredAnswer
                              ? "opacity-60"
                              : ""
                          }`}
                        >
                          {isCorrectChoice && (isAnswered || isAnsweredQuestion)
                            ? "✓ "
                            : ""}
                          {(isSelected || isStoredAnswer) &&
                          !isCorrectAnswer &&
                          !isCorrect &&
                          (isAnswered || isAnsweredQuestion)
                            ? "✗ "
                            : ""}
                          {choice}
                        </button>
                      );
                    })}
                  </div>

                  {(isAnswered || isAnsweredQuestion) && (
                    <div className="mb-4">
                      {isCorrect || isCorrectAnswer ? (
                        <div className="p-3 bg-green-100 border border-green-500 rounded-lg text-green-800 text-sm mb-3">
                          ✓ Correct!
                        </div>
                      ) : (
                        <div className="p-3 bg-red-100 border border-red-500 rounded-lg text-red-800 text-sm mb-3">
                          ✗ Incorrect. The correct answer is:{" "}
                          <strong>{q.correct}</strong>
                        </div>
                      )}

                      <div className="flex gap-2">
                        {(isCorrect || isCorrectAnswer) && (
                          <button
                            onClick={() => {
                              setHtmlContent(
                                q.html ||
                                  '<div style="padding: 20px; text-align: center; color: #999;">No details available for this question</div>'
                              );
                              setViewingHtml(true);
                            }}
                            className="flex-1 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition"
                          >
                            See More Detail
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6 mt-8 mb-6 sticky bottom-8">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <label className="text-sm font-semibold text-gray-700">
                  Difficulty Mode:
                </label>
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="difficulty"
                    checked={!allWrongAnswers}
                    onChange={() => regenerateTestWithDifficulty(false)}
                    className="w-4 h-4 text-indigo-600"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    Default (3 Choices)
                  </span>
                </label>
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="difficulty"
                    checked={allWrongAnswers}
                    onChange={() => regenerateTestWithDifficulty(true)}
                    className="w-4 h-4 text-indigo-600"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    Hard (All Choices)
                  </span>
                </label>
              </div>
              <div className="text-lg font-semibold text-gray-700 whitespace-nowrap">
                Score: {score}/{testQuestions.length}
              </div>
            </div>
          </div>

          <div className="mt-8 text-center">
            <button
              onClick={() => {
                setTestMode(false);
                setDisplayMode(null);
                setQuestionAnswers({});
                setQuestionRefs({});
              }}
              className="px-8 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition text-lg"
            >
              Finish Test
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (testMode && displayMode === "single") {
    const q = testQuestions[currentQuestionIndex];
    const isCorrect = selectedAnswer === q.correct;

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
        <div className="w-full">
          <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Difficulty Mode
            </label>
            <div className="flex items-center gap-4">
              <label className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="difficulty"
                  checked={!allWrongAnswers}
                  onChange={() => regenerateTestWithDifficulty(false)}
                  className="w-4 h-4 text-indigo-600"
                />
                <span className="ml-2 text-sm text-gray-700">
                  Default (3 Choices)
                </span>
              </label>
              <label className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="difficulty"
                  checked={allWrongAnswers}
                  onChange={() => regenerateTestWithDifficulty(true)}
                  className="w-4 h-4 text-indigo-600"
                />
                <span className="ml-2 text-sm text-gray-700">
                  Hard (All Choices)
                </span>
              </label>
            </div>
          </div>

          {answered && (
            <div className="mb-8" ref={nextButtonRef}>
              <div className="bg-white rounded-lg shadow-lg p-8">
                {isCorrect ? (
                  <div className="p-4 bg-green-100 border border-green-500 rounded-lg text-green-800 mb-6">
                    ✓ Correct!
                  </div>
                ) : (
                  <div className="p-4 bg-red-100 border border-red-500 rounded-lg text-red-800 mb-6">
                    ✗ Incorrect. The correct answer is:{" "}
                    <strong>{q.correct}</strong>
                  </div>
                )}

                <div className="flex justify-between items-center mb-6">
                  <div className="text-lg font-semibold text-gray-700">
                    Score: {score}/{testQuestions.length}
                  </div>
                  <button
                    onClick={nextQuestion}
                    className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
                  >
                    {currentQuestionIndex === testQuestions.length - 1
                      ? "Finish"
                      : "Next Question"}
                  </button>
                </div>

                {isCorrect && (
                  <button
                    onClick={() => {
                      setHtmlContent(
                        q.html ||
                          '<div style="padding: 20px; text-align: center; color: #999;">No details available for this question</div>'
                      );
                      setViewingHtml(true);
                    }}
                    className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                  >
                    See More Detail
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="bg-white rounded-lg shadow-lg p-8" ref={questionRef}>
            <div className="text-sm text-gray-500 mb-4">
              Question {currentQuestionIndex + 1} of {testQuestions.length}
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">
              {q.question}
            </h2>

            <div className="grid grid-cols-3 gap-2 mb-8">
              {q.choices.map((choice, idx) => {
                const isCorrectChoice = choice === q.correct;
                const isSelected = choice === selectedAnswer;
                let bgColor = "bg-white hover:bg-gray-50 border-gray-300";
                let textColor = "text-gray-800";
                let fontWeight = "";

                if (answered) {
                  if (isCorrectChoice) {
                    bgColor = "bg-green-100 border-2 border-green-600";
                    textColor = "text-green-900 font-semibold";
                    fontWeight = "font-bold";
                  } else if (isSelected && !isCorrect) {
                    bgColor = "bg-red-100 border-2 border-red-600";
                    textColor = "text-red-900 font-semibold";
                    fontWeight = "font-bold";
                  } else {
                    bgColor = "bg-gray-50";
                  }
                }

                return (
                  <button
                    key={idx}
                    onClick={() => handleAnswerSelect(choice)}
                    className={`p-2 text-left border-2 rounded text-sm transition cursor-pointer ${bgColor} ${textColor} ${fontWeight} ${
                      answered && !isCorrectChoice && !isSelected
                        ? "opacity-60"
                        : ""
                    }`}
                  >
                    {isCorrectChoice && answered ? "✓ " : ""}
                    {isSelected && !isCorrect && answered ? "✗ " : ""}
                    {choice}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (testMode === false && testQuestions.length > 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
        <div className="w-full">
          <div className="bg-white rounded-lg shadow-lg p-8 text-center">
            <h2 className="text-3xl font-bold text-gray-800 mb-4">
              Test Complete!
            </h2>
            <div className="text-6xl font-bold text-indigo-600 mb-4">
              {score}/{testQuestions.length}
            </div>
            <p className="text-xl text-gray-700 mb-8">
              {((score / testQuestions.length) * 100).toFixed(1)}%
            </p>
            <button
              onClick={() => {
                setTestQuestions([]);
                setTestMode(false);
                setDisplayMode(null);
                setQuestionAnswers({});
                questionRefsMap.current = {};
              }}
              className="px-8 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition text-lg"
            >
              Back to Questions
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="w-full">
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            Quiz Builder
          </h1>
          <p className="text-gray-600">
            Upload an Excel file with questions in column A and answers in
            column B. Minimum 4 questions required.
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-4">
              Upload Excel File
            </label>
            <div className="flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-indigo-400 rounded-lg cursor-pointer bg-indigo-50 hover:bg-indigo-100 transition">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="text-indigo-600 mb-2" size={32} />
                  <p className="text-sm text-gray-700 font-semibold">
                    Click to upload Excel file
                  </p>
                  <p className="text-xs text-gray-500">(.xlsx, .xls, .csv)</p>
                </div>
                <input
                  type="file"
                  className="hidden"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileUpload}
                />
              </label>
            </div>
          </div>

          {questions.length > 0 && (
            <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-4">
                  Difficulty Mode
                </label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name="difficulty"
                      checked={!allWrongAnswers}
                      onChange={() => setAllWrongAnswers(false)}
                      className="w-4 h-4 text-indigo-600"
                    />
                    <span className="ml-2 text-gray-700">
                      Default (3 Random Wrong Answers)
                    </span>
                  </label>
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name="difficulty"
                      checked={allWrongAnswers}
                      onChange={() => setAllWrongAnswers(true)}
                      className="w-4 h-4 text-indigo-600"
                    />
                    <span className="ml-2 text-gray-700">
                      Hard (All Wrong Answers)
                    </span>
                  </label>
                </div>
              </div>

              <button
                onClick={() => generateTest("single")}
                className="w-full py-3 bg-green-600 text-white font-bold text-lg rounded-lg hover:bg-green-700 transition mb-3"
              >
                Generate Test - See 1 Question at a Time
              </button>
              <button
                onClick={() => generateTest("all")}
                className="w-full py-3 bg-green-600 text-white font-bold text-lg rounded-lg hover:bg-green-700 transition"
              >
                Generate Test - See All Questions
              </button>
            </div>
          )}
        </div>

        {questions.length > 0 && (
          <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              Questions Added ({questions.length})
            </h2>
            <div className="space-y-4">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="p-4 border border-gray-200 rounded-lg"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="font-semibold text-gray-800">
                        {q.question}
                      </p>
                      <p className="text-sm text-green-700 mt-2">
                        ✓ {q.correct}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteQuestion(q.id)}
                      className="ml-4 p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
