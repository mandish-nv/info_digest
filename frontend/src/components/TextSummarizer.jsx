import { useState, useRef, useEffect } from "react";
import { summarizeFile, summarizeText } from "../api/summarize";
import { attachSummaryFile, createSummary, updateFeedback } from "../api/summaries";
import { getErrorMessage } from "../api/client";
import useSession from "../hooks/useSession";
import "../styles/TextSummarizer.css";

export default function TextSummarizer() {
  const [text, setText] = useState("");
  const [summarizeResult, setSummarizeResult] = useState("");
  const [originalSentencesCount, setOriginalSentencesCount] = useState(0);
  const [summarySentencesCount, setSummarySentencesCount] = useState(0);
  const [wordCount, setWordCount] = useState(0);
  const [summaryWordCount, setSummaryWordCount] = useState(0);
  const [keywords, setKeywords] = useState([]);
  const [inputMedium, setInputMedium] = useState("text");
  const [summaryType, setSummaryType] = useState("extractive");
  const [uploadedFile, setUploadedFile] = useState(null); // State to store the File object
  const [uploadStatus, setUploadStatus] = useState("");
  const [originalContentText, setOriginalContentText] = useState(""); // To store the original text for side-by-side display

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isCopied, setIsCopied] = useState(false);

  // Create a ref for the summary results container
  const summaryResultsRef = useRef(null);

  const { isLoggedIn: loggedInUser } = useSession();
  // Id of the summary saved for the current result (null for guests or if saving failed).
  const summaryIdRef = useRef(null);

  const summaryOptions = [
    { label: "Very Short", ratio: 0.05, value: "very_short" },
    { label: "Short", ratio: 0.15, value: "short" },
    { label: "Medium", ratio: 0.25, value: "medium" },
    { label: "Long", ratio: 0.4, value: "long" },
  ];

  // default to 'Medium' which is index 2
  const [selectedIndex, setSelectedIndex] = useState(2);

  const selectedOption = summaryOptions[selectedIndex];
  const ratio = selectedOption.ratio;
  const selectedOptionValue = selectedOption.value;

  const handleSliderChange = (event) => {
    setSelectedIndex(parseInt(event.target.value, 10));
  };

  // Effect to scroll to the summary results section when summarizeResult changes
  useEffect(() => {
    if (summarizeResult && summaryResultsRef.current) {
      summaryResultsRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [summarizeResult]);

  const handleSummarize = async (e) => {
    e.preventDefault();
    if (inputMedium === "text") {
      if (!text.trim()) {
        setError("Please enter some text first.");
        return;
      }
    }
    if (inputMedium === "file") {
      if (!uploadedFile) {
        setError("Please select a file first.");
        return;
      }
    }
    setLoading(true);
    setError("");
    setSummarizeResult("");
    setOriginalSentencesCount(0);
    setSummarySentencesCount(0);
    setWordCount(0);
    setSummaryWordCount(0);
    setKeywords([]);
    setOriginalContentText(""); // Clear previous original text
    summaryIdRef.current = null;

    let data;
    try {
      const options = { ratio, selectedOptionValue, summaryType };
      if (inputMedium === "text") {
        data = await summarizeText(text, options);
      } else if (inputMedium === "file") {
        data = await summarizeFile(uploadedFile, options);
      } else {
        setError("Select an input medium");
        return;
      }
      setSummarizeResult(data.summary);
      setOriginalSentencesCount(data.original_length_sentences);
      setSummarySentencesCount(data.summary_sentences_count);
      setWordCount(data.originalWordCount);
      setSummaryWordCount(data.summaryWordCount);
      setKeywords(data.keywords);
      setOriginalContentText(data.originalContentText); // Set original text
      setSelectedRating(null)

      if (loggedInUser) {
        // user_id is taken from the auth token on the server.
        const summaryData = {
          originalContent: {
            text: data.originalContentText,
            wordCount: data.originalWordCount,
            sentenceCount: data.original_length_sentences,
          },
          summarizedContent: {
            text: data.summary,
            wordCount: data.summaryWordCount,
            sentenceCount: data.summary_sentences_count,
          },
          keywords: data.keywords,
          feedback: selectedRating,
          summaryLength: selectedIndex,
          summaryType: summaryType,
          inputMedium: {
            type: inputMedium,
            // ...(inputMedium === "file" && {
            //   file: {
            //     name: uploadedFile.name,
            //     filePath: `/temp_uploads/${uploadedFile.name}`, // Store the path relative to the server
            //     type: uploadedFile.type,
            //     size: uploadedFile.size,
            //   },
            // }),
            // ...(inputMedium === "image" && {
            //   image: uploadedImage,
            // }),
          },
        };
        try {
          const res = await createSummary(summaryData);
          summaryIdRef.current = res.summary._id;
          if (inputMedium === "file") {
            await attachSummaryFile(summaryIdRef.current, uploadedFile);
          }
          // Using a custom modal/message box instead of alert()
          showCustomMessage(res.message);
        } catch (err) {
          console.error(
            "Error saving summary",
            err.response ? err.response.data : err.message
          );
          showCustomMessage(`Error saving summary: ${getErrorMessage(err)}`);
        }
      }
    } catch (err) {
      console.error(
        "Error summarizing text:",
        err.response ? err.response.data : err.message
      );
      setError(
        err.response ? getErrorMessage(err, "Failed to summarize text") : "Network error"
      );
    } finally {
      setLoading(false);
    }
  };

  const [selectedRating, setSelectedRating] = useState(null);

  const handleRatingChange = (event) => {
    setSelectedRating(parseInt(event.target.value));
  };

  const submitFeedback = async () => {
    if (!loggedInUser || !summaryIdRef.current) {
      showCustomMessage("Please log in to rate summaries. Ratings are saved with your summary history.");
      return;
    }
    try {
      const res = await updateFeedback(summaryIdRef.current, selectedRating);
      showCustomMessage(res.message);
    } catch (err) {
      console.error(
        "Error saving summary",
        err.response ? err.response.data : err.message
      );
      showCustomMessage(`Error submitting feedback: ${getErrorMessage(err)}`);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0]; // Get the first file
    if (file) {
      setUploadedFile(file); // Store the file object
      setUploadStatus(`File selected: ${file.name}`);
    } else {
      setUploadedFile(null);
      setUploadStatus("No file selected.");
    }
  };

  // Custom message box function
  const showCustomMessage = (message) => {
    const messageBox = document.createElement("div");
    messageBox.className = "custom-message-box";
    // Built with textContent (not innerHTML) so server/file-name text can't inject HTML.
    const content = document.createElement("div");
    content.className = "custom-message-content";
    const text = document.createElement("p");
    text.textContent = message;
    const button = document.createElement("button");
    button.className = "custom-message-button";
    button.textContent = "OK";
    button.onclick = () => messageBox.remove();
    content.append(text, button);
    messageBox.append(content);
    document.body.appendChild(messageBox);
  };

  const handleCopySummary = async () => {
    try {
      // Use the Clipboard API to copy the text
      await navigator.clipboard.writeText(summarizeResult);
      // Set the state to show feedback
      setIsCopied(true);
      // Reset the button text after 2 seconds
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  return (
    <div className="App">
      {error && <div className="error-message">Error: {error}</div>}
      {loading && <div className="loading-message">Loading...</div>}

      <section className="summarizer-section">
        <h2>Summarization</h2>
        <form onSubmit={handleSummarize} className="summarizer-form">
          <div className="controls-container">
            {" "}
            {/* New container */}
            <div className="summary-length-card">
              <h1 className="summary-length-title">Summary Length</h1>
              <div className="summary-length-slider-container">
                <span className="slider-min-label">Short</span>
                <input
                  type="range"
                  id="summary-length-slider"
                  min="0" // Corresponds to the first option (Very Short)
                  max={summaryOptions.length - 1} // Corresponds to the last option (Long)
                  step="1" // Ensure discrete steps
                  value={selectedIndex} // Current index of the selected option
                  onChange={handleSliderChange}
                  className="summary-slider"
                />
                <span className="slider-max-label">Long</span>
              </div>
            </div>

            <div className="summary-length-card">
              <h1 className="summary-length-title">Summary Type</h1>
              <div className="input-medium-selector-card">
                <span
                  className={`input-medium-option ${
                    summaryType === "extractive" ? "active" : ""
                  }`}
                  onClick={() => {
                    setSummaryType("extractive");
                    setError("");
                  }}
                >
                  Extractive
                </span>
                <span
                  className={`input-medium-option ${
                    summaryType === "abstractive" ? "active" : ""
                  }`}
                  onClick={() => {
                    setSummaryType("abstractive");
                    setError("");
                  }}
                >
                  Abstractive
                </span>
              </div>
            </div>
            <div className="summary-length-card">
              {" "}
              <h1 className="summary-length-title">Input Type</h1>
              <div className="input-medium-selector-card">
                {" "}
                {/* Renamed for specific styling */}
                <span
                  className={`input-medium-option ${
                    inputMedium === "text" ? "active" : ""
                  }`}
                  onClick={() => {
                    setInputMedium("text");
                    setText("");
                    setError("");
                    setUploadedFile(null);
                    setUploadStatus("");
                  }}
                >
                  Text input
                </span>
                <span
                  className={`input-medium-option ${
                    inputMedium === "file" ? "active" : ""
                  }`}
                  onClick={() => {
                    setInputMedium("file");
                    setUploadStatus("");
                    setUploadedFile(null);
                    setText("");
                    setError("");
                  }}
                >
                  File input
                </span>
              </div>
            </div>
          </div>
          {inputMedium === "text" && (
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Enter text to summarize"
              rows="8"
              cols="80"
              className="text-input"
            ></textarea>
          )}
          {inputMedium === "file" && (
            <div className="file-input-container">
              <p>Enter .docx, .txt or .pdf</p>
              <input
                type="file"
                onChange={handleFileChange}
                accept=".docx,.pdf,.txt"
                className="file-input"
              />
              {uploadStatus && <p className="upload-status">{uploadStatus}</p>}
            </div>
          )}
          <div ref={summaryResultsRef}></div>
          <button type="submit" disabled={loading} className="summarize-button">
            Summarize
          </button>
          
        </form>

        

        {summarizeResult && (
          <div className="summary-results-container">
            <div className="content-panel">
              <h4>Original Text:</h4>
              <span className="large-content-text">{originalContentText}</span>
              <span>Original Text Length: {originalSentencesCount} sentences</span>
              <span>Original word count: {wordCount}</span>
            </div>

            <div className="content-panel">
              <h4>Summary:</h4>
              <span className="large-content-text">{summarizeResult}</span>
              <div className="button-container">
                <button
                  onClick={handleCopySummary}
                  className={`copy-button ${isCopied ? 'copied' : ''}`}
                >
                  {isCopied ? 'Copied!' : 'Copy'}
                </button>
              </div>

              <span>Summary Length: {summarySentencesCount} sentences</span>
              <span>Summary word count: {summaryWordCount}</span>
              <span>Keywords: </span>
              <ul className="keywords-list">
                {keywords.map((word, index) => (
                  <li key={index}>{word}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {summarizeResult && (
          <div className="feedback-section">
            <h1 className="feedback-title">Rate Your Experience</h1>
            <div className="rating-options">
              {[1, 2, 3, 4, 5].map((rating) => (
                <div key={rating} className="rating-option">
                  <input
                    type="radio"
                    id={`rating-${rating}`}
                    name="feedback-rating"
                    value={rating}
                    checked={selectedRating === rating}
                    onChange={handleRatingChange}
                    className="rating-input"
                  />
                  <label htmlFor={`rating-${rating}`} className="rating-label">
                    {rating}
                  </label>
                  <span className="rating-text">
                    {rating === 1 && "Very Poor"}
                    {rating === 2 && "Poor"}
                    {rating === 3 && "Average"}
                    {rating === 4 && "Good"}
                    {rating === 5 && "Excellent"}
                  </span>
                </div>
              ))}
            </div>

            <div>
              <button
                onClick={submitFeedback}
                disabled={selectedRating === null}
                className="submit-feedback-button"
              >
                Submit Feedback
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
