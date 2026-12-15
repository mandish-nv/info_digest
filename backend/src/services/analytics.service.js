const Summary = require("../models/summary.model");

// summaryLength is stored as 0-3 (index of the frontend length slider).
const LENGTH_LABELS = {
  0: "Very Short",
  1: "Short",
  2: "Medium",
  3: "Long",
};

async function getAnalytics() {
  const totalSummaries = await Summary.countDocuments();

  // Define the length labels for mapping numeric categories to strings
  const lengthLabels = LENGTH_LABELS;

  // Run all aggregation queries in parallel for efficiency
  const [
    statsByLength,
    feedbackDistribution,
    inputMediumStats,
    lengthDistribution,
    summaryTypeDistribution, // Added new variable for summary type distribution
  ] = await Promise.all([
    // New aggregation: Calculate all content stats grouped by summaryLength
    Summary.aggregate([
      {
        $match: { summaryLength: { $in: Object.keys(lengthLabels).map(Number) } }
      },
      {
        $group: {
          _id: "$summaryLength", // Group by the length category (0, 1, 2, 3)
          avgOriginalWordCount: { $avg: "$originalContent.wordCount" },
          avgOriginalSentenceCount: { $avg: "$originalContent.sentenceCount" },
          avgSummarizedWordCount: { $avg: "$summarizedContent.wordCount" },
          avgSummarizedSentenceCount: { $avg: "$summarizedContent.sentenceCount" },
          avgCompressionRatio: {
            $avg: {
              // Safely calculate division, avoiding divide-by-zero errors
              $cond: [
                { $eq: ["$originalContent.wordCount", 0] },
                0, // Return 0 if original word count is 0
                { $divide: ["$summarizedContent.wordCount", "$originalContent.wordCount"] }
              ]
            }
          }
        }
      }
    ]),

    // Feedback distribution (1–5) and includes null feedback
    Summary.aggregate([
      { $group: { _id: "$feedback", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),

    // Input medium type distribution
    Summary.aggregate([
      { $group: { _id: "$inputMedium.type", count: { $sum: 1 } } },
    ]),

    // Count of summaries for each length category
    Summary.aggregate([
      { $match: { summaryLength: { $in: Object.keys(lengthLabels).map(Number) } } },
      { $group: { _id: "$summaryLength", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    // New aggregation: Count summaries by type (extractive vs. abstractive)
    Summary.aggregate([
      { $group: { _id: "$summaryType", count: { $sum: 1 } } },
    ]),
  ]);

  // --- Data Transformation ---

  // Create the nested objects for stats by length required by the frontend
  const { originalContentStatsByLength, summarizedContentStatsByLength } =
    statsByLength.reduce((acc, stat) => {
      const label = lengthLabels[stat._id];
      if (label) {
        acc.originalContentStatsByLength[label] = {
          avgWordCount: stat.avgOriginalWordCount || 0,
          avgSentenceCount: stat.avgOriginalSentenceCount || 0,
        };
        acc.summarizedContentStatsByLength[label] = {
          avgWordCount: stat.avgSummarizedWordCount || 0,
          avgSentenceCount: stat.avgSummarizedSentenceCount || 0,
          avgCompressionRatio: stat.avgCompressionRatio || 0,
        };
      }
      return acc;
    }, { originalContentStatsByLength: {}, summarizedContentStatsByLength: {} });

  // Map the length distribution counts to labels for the pie chart
  const mappedLengthDistribution = lengthDistribution.map((entry) => ({
    label: lengthLabels[entry._id] || "Unknown",
    count: entry.count,
  }));

  return {
    totalSummaries,
    originalContentStats: {
      // This part is mainly for the pie chart now
      lengthDistribution: mappedLengthDistribution,
    },
    // The new, detailed stats objects
    originalContentStatsByLength,
    summarizedContentStatsByLength,
    feedbackAnalysis: feedbackDistribution.map((f) => ({
      rating: f._id,
      count: f.count,
    })),
    inputMediumDistribution: inputMediumStats.map((i) => ({
      type: i._id,
      count: i.count,
    })),
    summaryTypeDistribution: summaryTypeDistribution.map((s) => ({
      type: s._id,
      count: s.count,
    })),
  };
}

module.exports = { getAnalytics };
